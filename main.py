import math
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Перевірка, чи працює сервер
@app.get("/")
def root():
    return {"status": "ok", "message": "Сервер Place in Space працює!"}

# Тестова кнопка зв'язку з фронтендом
@app.get("/api/hello")
def say_hello():
    return {"message": "Привіт від бекенду!"}

# 1-й закон Кеплера: розрахунок форми еліпса та зміщення Сонця
@app.get("/api/kepler/ellipse")
def calculate_ellipse(a: float = 1.50, e: float = 0.45):
    if a <= 0:
        raise HTTPException(status_code=400, detail="Велика піввісь 'a' має бути більшою за 0!")
    if not (0 <= e <= 0.9):
        raise HTTPException(status_code=400, detail="Ексцентриситет 'e' має бути від 0 до 0.9!")

    b = round(a * math.sqrt(1 - e ** 2), 4)
    sun_offset_c = round(a * e, 4)
    perihelion = round(a * (1 - e), 4)
    aphelion = round(a * (1 + e), 4)

    points = []
    steps = 100
    for i in range(steps):
        angle = (2 * math.pi * i) / steps
        x = round(a * math.cos(angle) - sun_offset_c, 4)
        y = round(b * math.sin(angle), 4)
        points.append({"x": x, "y": y})

    return {
        "semi_major_axis_a": a,
        "semi_minor_axis_b": b,
        "eccentricity_e": e,
        "sun_offset_c": sun_offset_c,
        "perihelion_au": perihelion,
        "aphelion_au": aphelion,
        "orbit_points": points
    }

# 2-й закон Кеплера: площа секторів та пояснення швидкості
@app.get("/api/kepler/second-law")
def calculate_second_law(angle_deg: float = 120, e: float = 0.45, sectors: int = 4, days: int = 30, a: float = 1.50):
    if not (0 <= e <= 0.9) or a <= 0 or sectors <= 0 or days <= 0:
        raise HTTPException(status_code=400, detail="Перевірте правильність введених параметрів!")

    b = a * math.sqrt(1 - e ** 2)
    total_area = math.pi * a * b
    period_days = (a ** 1.5) * 365.25

    sector_area = round(total_area * (days / period_days), 4)
    angle_rad = math.radians(angle_deg)
    distance_r = round((a * (1 - e ** 2)) / (1 + e * math.cos(angle_rad)), 4)

    return {
        "sector_area_au2": sector_area,
        "distance_r_au": distance_r,
        "sectors_count": sectors,
        "formula_text": f"A₁ = A₂ = ... = A{sectors} = {sector_area} а.о.²",
        "explanation": (
            f"За кожні {days} діб планета замітає однакову площу {sector_area} а.о.². "
            f"На куті {angle_deg}° відстань до Сонця становить {distance_r} а.о. — "
            f"чим ближче до Сонця (менше r), тим швидше рухається планета, щоб встигнути покрити ту саму площу."
        )
    }

# 3-й закон Кеплера: калькулятор періодів обертання для двох планет
@app.get("/api/kepler/periods")
def calculate_periods(a1: float = 1.00, a2: float = 1.52):
    if a1 <= 0 or a2 <= 0:
        raise HTTPException(status_code=400, detail="Радіуси орбіт a₁ та a₂ мають бути більшими за нуль!")

    a1_cubed = round(a1 ** 3, 4)
    a2_cubed = round(a2 ** 3, 4)

    t1 = round(math.sqrt(a1_cubed), 4)
    t2 = round(math.sqrt(a2_cubed), 4)
    ratio = round(t2 / t1, 4)

    return {
        "planet1": {
            "radius_au": a1,
            "period_years": t1,
            "steps": [
                f"Крок 1: Підносимо радіус до кубу: {a1}³ = {a1_cubed}",
                f"Крок 2: Добуваємо квадратний корінь: √{a1_cubed} = {t1} земних років"
            ]
        },
        "planet2": {
            "radius_au": a2,
            "period_years": t2,
            "steps": [
                f"Крок 1: Підносимо радіус до кубу: {a2}³ = {a2_cubed}",
                f"Крок 2: Добуваємо квадратний корінь: √{a2_cubed} = {t2} земних років"
            ]
        },
        "comparison": f"Період другої планети у {ratio} разів більший за період першої."
    }

# Довідник реальних астрономічних даних 8 планет Сонячної системи (джерело: NASA)
PLANETS_DATA = {
    "mercury": {
        "name": "Меркурій",
        "semi_major_axis_au": 0.387,
        "eccentricity": 0.206,
        "orbital_period_years": 0.241,
        "orbital_period_days": 88.0,
        "mean_velocity_kms": 47.4,
        "diameter_km": 4879,
        "mass_10_24_kg": 0.330,
        "mean_temp_c": 167
    },
    "venus": {
        "name": "Венера",
        "semi_major_axis_au": 0.723,
        "eccentricity": 0.007,
        "orbital_period_years": 0.615,
        "orbital_period_days": 224.7,
        "mean_velocity_kms": 35.0,
        "diameter_km": 12104,
        "mass_10_24_kg": 4.87,
        "mean_temp_c": 464
    },
    "earth": {
        "name": "Земля",
        "semi_major_axis_au": 1.000,
        "eccentricity": 0.017,
        "orbital_period_years": 1.000,
        "orbital_period_days": 365.2,
        "mean_velocity_kms": 29.8,
        "diameter_km": 12756,
        "mass_10_24_kg": 5.97,
        "mean_temp_c": 15
    },
    "mars": {
        "name": "Марс",
        "semi_major_axis_au": 1.524,
        "eccentricity": 0.094,
        "orbital_period_years": 1.881,
        "orbital_period_days": 687.0,
        "mean_velocity_kms": 24.1,
        "diameter_km": 6792,
        "mass_10_24_kg": 0.642,
        "mean_temp_c": -65
    },
    "jupiter": {
        "name": "Юпітер",
        "semi_major_axis_au": 5.204,
        "eccentricity": 0.049,
        "orbital_period_years": 11.86,
        "orbital_period_days": 4331.0,
        "mean_velocity_kms": 13.1,
        "diameter_km": 142984,
        "mass_10_24_kg": 1898.0,
        "mean_temp_c": -110
    },
    "saturn": {
        "name": "Сатурн",
        "semi_major_axis_au": 9.582,
        "eccentricity": 0.052,
        "orbital_period_years": 29.45,
        "orbital_period_days": 10747.0,
        "mean_velocity_kms": 9.7,
        "diameter_km": 120536,
        "mass_10_24_kg": 568.0,
        "mean_temp_c": -140
    },
    "uranus": {
        "name": "Уран",
        "semi_major_axis_au": 19.201,
        "eccentricity": 0.047,
        "orbital_period_years": 84.02,
        "orbital_period_days": 30589.0,
        "mean_velocity_kms": 6.8,
        "diameter_km": 51118,
        "mass_10_24_kg": 86.8,
        "mean_temp_c": -195
    },
    "neptune": {
        "name": "Нептун",
        "semi_major_axis_au": 30.047,
        "eccentricity": 0.010,
        "orbital_period_years": 164.8,
        "orbital_period_days": 59800.0,
        "mean_velocity_kms": 5.4,
        "diameter_km": 49528,
        "mass_10_24_kg": 102.0,
        "mean_temp_c": -200
    }
}

# Розрахунок поточної орбітальної швидкості (можна передати назву планети або вручну a та e)
@app.get("/api/kepler/velocity")
def calculate_current_velocity(angle_deg: float = 0, a: float = 1.50, e: float = 0.45, planet: str = None):
    planet_name = "Користувацька орбіта"

    # Якщо передано назву планети (наприклад, ?planet=mars), беремо її реальні a та e
    if planet:
        planet_info = PLANETS_DATA.get(planet.lower())
        if not planet_info:
            raise HTTPException(
                status_code=404,
                detail="Планету не знайдено! Доступні: mercury, venus, earth, mars, jupiter, saturn, uranus, neptune."
            )
        a = planet_info["semi_major_axis_au"]
        e = planet_info["eccentricity"]
        planet_name = planet_info["name"]

    if a <= 0:
        raise HTTPException(status_code=400, detail="Велика піввісь 'a' має бути більшою за 0!")
    if not (0 <= e <= 0.9):
        raise HTTPException(status_code=400, detail="Ексцентриситет 'e' має бути від 0 до 0.9!")

    MU_SUN = 887.128
    angle_rad = math.radians(angle_deg)
    r = (a * (1 - e ** 2)) / (1 + e * math.cos(angle_rad))
    velocity_kms = math.sqrt(MU_SUN * ((2 / r) - (1 / a)))

    return {
        "planet": planet_name,
        "angle_deg": angle_deg,
        "distance_r_au": round(r, 4),
        "velocity_kms": round(velocity_kms, 2),
        "formula": "v = √(μ * (2/r - 1/a))",
        "explanation": (
            f"({planet_name}) На куті {angle_deg}° планета знаходиться на відстані {round(r, 4)} а.о. від Сонця "
            f"і рухається зі швидкістю {round(velocity_kms, 2)} км/с."
        )
    }

# Отримати дані всіх 8 планет
@app.get("/api/planets")
def get_all_planets():
    return PLANETS_DATA

# Отримати дані конкретної планети за назвою
@app.get("/api/planets/{planet_id}")
def get_planet(planet_id: str):
    planet = PLANETS_DATA.get(planet_id.lower())
    if not planet:
        raise HTTPException(
            status_code=404,
            detail="Планету не знайдено! Доступні: mercury, venus, earth, mars, jupiter, saturn, uranus, neptune."
        )
    return planet
