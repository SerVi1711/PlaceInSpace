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

MU_SUN = 887.128  # Гравітаційний параметр Сонця (а.о. * (км/с)^2)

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
    """
    Розраховує геометрію еліптичної орбіти за 1-м законом Кеплера.
    Параметри: a (велика піввісь в а.о.), e (ексцентриситет 0..0.9).
    Результат: параметри еліпса, точки орбіти, формули та покрокове пояснення.
    """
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
        "orbit_points": points,
        "formula": "b = a · √(1 − e²)",
        "steps": [
            "Формула: b = a · √(1 − e²)",
            f"Крок 1: Мала піввісь орбіти: b = {a} · √(1 − {e}²) = {b} а.о.",
            f"Крок 2: Відстань від центру еліпса до Сонця: c = {a} · {e} = {sun_offset_c} а.о.",
            f"Крок 3: Перигелій (найближче до Сонця): r_p = {a} · (1 − {e}) = {perihelion} а.о.",
            f"Крок 4: Афелій (найдальше від Сонця): r_a = {a} · (1 + {e}) = {aphelion} а.о."
        ],
        "explanation": (
            f"a — велика піввісь (а.о.), b — мала піввісь (а.о.), e — ексцентриситет (без одиниць, від 0 до 1), "
            f"c — зміщення Сонця від центру еліпса (а.о.). "
            f"Сонце стоїть не в центрі, а у фокусі, тому відстань до планети змінюється від {perihelion} а.о. до {aphelion} а.о."
        )
    }

# 2-й закон Кеплера: площа секторів та пояснення швидкості
@app.get("/api/kepler/second-law")
def calculate_second_law(angle_deg: float = 120, e: float = 0.45, sectors: int = 4, days: int = 30, a: float = 1.50):
    """
    Розраховує площу орбітального сектора та відстань до Сонця за 2-м законом Кеплера.
    Параметри: angle_deg (кут у градусах), e (ексцентриситет), sectors (кількість секторів), days (діб), a (велика піввісь).
    Результат: площа сектора, відстань r, формула, кроки розрахунку та пояснення.
    """
    if not (0 <= e <= 0.9) or a <= 0 or sectors <= 0 or days <= 0:
        raise HTTPException(status_code=400, detail="Перевірте правильність введених параметрів!")

    b = a * math.sqrt(1 - e ** 2)
    total_area = math.pi * a * b
    period_days = (a ** 1.5) * 365.25

    sector_area = round(total_area * (days / period_days), 4)
    angle_rad = math.radians(angle_deg)
    distance_r = round((a * (1 - e ** 2)) / (1 + e * math.cos(angle_rad)), 4)

    perihelion = round(a * (1 - e), 4)
    aphelion = round(a * (1 + e), 4)
    v_perihelion = round(math.sqrt(MU_SUN * ((2 / perihelion) - (1 / a))), 2)
    v_aphelion = round(math.sqrt(MU_SUN * ((2 / aphelion) - (1 / a))), 2)

    return {
        "sector_area_au2": sector_area,
        "distance_r_au": distance_r,
        "sectors_count": sectors,
        "perihelion_au": perihelion,
        "aphelion_au": aphelion,
        "perihelion_velocity_kms": v_perihelion,
        "aphelion_velocity_kms": v_aphelion,
        "formula_text": "v₁ · r₁ = v₂ · r₂",
        "formula": "v₁ · r₁ = v₂ · r₂",
        "steps": [
            "Формула: v₁ · r₁ = v₂ · r₂",
            f"Крок 1: Повна площа еліпса: S = π · {a} · {round(b, 4)} = {round(total_area, 4)} а.о.²",
            f"Крок 2: Період обертання: T = {round(period_days, 1)} діб",
            f"Крок 3: Площа сектора за {days} діб: A = {round(total_area, 4)} · ({days} / {round(period_days, 1)}) = {sector_area} а.о.²",
            f"Крок 4: Відстань до Сонця на куті {angle_deg}°: r = {distance_r} а.о.",
            f"Крок 5: Перигелій і афелій: {v_perihelion} · {perihelion} ≈ {v_aphelion} · {aphelion}"
        ],
        "explanation": (
            f"A — площа сектора (а.о.²), t — час (доби), T — повний період обертання (доби), "
            f"r — відстань до Сонця (а.о.), v — швидкість планети (км/с). "
            f"За рівні проміжки часу замітається однакова площа {sector_area} а.о.². "
            f"У перигелії та афелії працює v₁ · r₁ = v₂ · r₂: менша відстань — більша швидкість, і навпаки."
        )
    }


# 3-й закон Кеплера: калькулятор періодів обертання для двох планет
@app.get("/api/kepler/periods")
def calculate_periods(a1: float = 1.00, a2: float = 1.52):
    """
    Розраховує та порівнює періоди обертання двох планет за 3-м законом Кеплера (T² = a³).
    Параметри: a1, a2 (великі півосі орбіт у а.о.).
    Результат: періоди обох планет у земних роках, покрокове обчислення та порівняння.
    """
    if a1 <= 0 or a2 <= 0:
        raise HTTPException(status_code=400, detail="Радіуси орбіт a₁ та a₂ мають бути більшими за нуль!")

    a1_cubed = round(a1 ** 3, 4)
    a2_cubed = round(a2 ** 3, 4)

    t1_exact = math.sqrt(a1 ** 3)
    t2_exact = math.sqrt(a2 ** 3)
    t1 = round(t1_exact, 4)
    t2 = round(t2_exact, 4)
    ratio = round(t2_exact / t1_exact, 4)

    return {
        "formula": "T² = a³",
        "general_formula": "T² / a³ = 4π² / (G · (M + m))",
        "planet1": {
            "radius_au": a1,
            "period_years": t1,
            "steps": [
                f"Крок 1: Підносимо велику піввісь до кубу: {a1}³ = {a1_cubed}",
                f"Крок 2: Добуваємо корінь: √{a1_cubed} = {t1} років"
            ]
        },
        "planet2": {
            "radius_au": a2,
            "period_years": t2,
            "steps": [
                f"Крок 1: Підносимо велику піввісь до кубу: {a2}³ = {a2_cubed}",
                f"Крок 2: Добуваємо корінь: √{a2_cubed} = {t2} років"
            ]
        },
        "comparison": (
            f"T² = a³ (для Сонця, роки й а.о.); загалом T² / a³ = 4π² / (G · (M + m)). "
            f"T — період обертання (тут у земних роках, у фізиці зазвичай у секундах), "
            f"a — велика піввісь (тут в а.о., у фізиці в метрах). "
            f"Для інших зір чи супутників потрібна загальна формула, де M і m — маси тіл (кг), G — гравітаційна стала. "
            f"Період другої планети у {ratio} разів більший за період першої."
        )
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
    """
    Розраховує миттєву орбітальну швидкість планети за рівнянням віс-віва.
    Параметри: angle_deg (кут орбіти), a (велика піввісь), e (ексцентриситет), planet (назва планети).
    Результат: відстань до Сонця, швидкість у км/с, формула, кроки розрахунку та пояснення.
    """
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

    angle_rad = math.radians(angle_deg)
    r = (a * (1 - e ** 2)) / (1 + e * math.cos(angle_rad))
    velocity_kms = math.sqrt(MU_SUN * ((2 / r) - (1 / a)))

    r_rounded = round(r, 4)
    v_rounded = round(velocity_kms, 2)

    return {
        "planet": planet_name,
        "angle_deg": angle_deg,
        "distance_r_au": r_rounded,
        "velocity_kms": v_rounded,
        "formula": "v = √(μ · (2 / r − 1 / a))",
        "steps": [
            "Формула: v = √(μ · (2 / r − 1 / a))",
            f"Крок 1: Відстань до Сонця на куті {angle_deg}°: r = {r_rounded} а.о.",
            f"Крок 2: Орбітальна швидкість: v = √({MU_SUN} · (2 / {r_rounded} − 1 / {a})) = {v_rounded} км/с"
        ],
        "explanation": (
            f"v — швидкість (км/с), r — поточна відстань до Сонця (а.о.), a — велика піввісь (а.о.), "
            f"μ — гравітаційний параметр Сонця (підібраний під а.о. і км/с; у СІ беруть G · M у м³/с²). "
            f"Для {planet_name} на куті {angle_deg}° виходить {v_rounded} км/с на відстані {r_rounded} а.о."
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

INNER_PLANETS = {"mercury", "venus"}


def _get_planet_configs(planet_key: str) -> list[tuple[float, str]]:
    """
    Повертає список (кут_відносно_Землі_проти_годинникової, назва_конфігурації)
    для стандартної астрономічної системи координат (вигляд з Північного полюса):
    - Кути зростають ПРОТИ годинникової стрілки (0° справа -> 90° зверху -> 180° зліва -> 270° знизу).
    - 90° (або +elong) проти годинникової від Землі — Східна конфігурація (видна ввечері).
    - 270° (або -elong) проти годинникової від Землі — Західна конфігурація (видна вранці).
    """
    if planet_key in INNER_PLANETS:
        r_earth = PLANETS_DATA["earth"]["semi_major_axis_au"]
        r_planet = PLANETS_DATA[planet_key]["semi_major_axis_au"]
        # Геліоцентричний кут максимальної елонгації (для Венери ~46.3°, для Меркурія ~67.2°)
        elong_helio = round(math.degrees(math.acos(r_planet / r_earth)), 2)
        return [
            (0.0, "Нижнє сполучення"),
            (elong_helio, "Східна максимальна елонгація"),
            (180.0, "Верхнє сполучення"),
            (round(360.0 - elong_helio, 2), "Західна максимальна елонгація")
        ]
    else:
        return [
            (0.0, "Протистояння"),
            (90.0, "Східна квадратура"),
            (180.0, "Сполучення"),
            (270.0, "Західна квадратура")
        ]


# Перевірка поточної конфігурації під час руху планет (з автопаузою)
@app.get("/api/planets/configurations/check")
def check_planetary_configuration(
    planet: str,
    earth_angle_deg: float,
    planet_angle_deg: float,
    tolerance_deg: float = 1.5
):
    """
    Перевіряє конфігурацію при будь-якому положенні Землі та планети на орбітах
    (кути рахуються проти годинникової стрілки).
    Якщо планети стали в конфігурацію — повертає її назву та should_pause=True.
    """
    planet_key = planet.lower()
    if planet_key == "earth" or planet_key not in PLANETS_DATA:
        raise HTTPException(
            status_code=400,
            detail="Вкажіть іншу планету: mercury, venus, mars, jupiter, saturn, uranus або neptune."
        )

    rel_angle = (planet_angle_deg - earth_angle_deg) % 360
    configs = _get_planet_configs(planet_key)
    planet_name = PLANETS_DATA[planet_key]["name"]

    for target_angle, config_name in configs:
        diff = abs((rel_angle - target_angle + 180) % 360 - 180)
        if diff <= tolerance_deg:
            return {
                "planet": planet_name,
                "configuration": config_name,
                "should_pause": True,
                "explanation": (
                    f"{planet_name} та Земля увійшли в конфігурацію «{config_name}» "
                    f"(різниця кутів становить {round(rel_angle, 1)}°)."
                )
            }


    return {
        "planet": planet_name,
        "configuration": None,
        "should_pause": False
    }


# Перемотка вперед (проти годинникової) або назад (за годинниковою) до сусідньої конфігурації
@app.get("/api/planets/configurations/step")
def step_planetary_configuration(
    planet: str,
    earth_angle_deg: float,
    planet_angle_deg: float,
    direction: str = "forward"
):
    @app.get("/api/planets/configurations/synodic")
def synodic_period(planet: str):
    """Синодичний період планети відносно Землі + формули, кроки, пояснення."""
    planet_key = planet.lower()
    if planet_key == "earth" or planet_key not in PLANETS_DATA:
        raise HTTPException(
            status_code=400,
            detail="Вкажіть іншу планету: mercury, venus, mars, jupiter, saturn, uranus або neptune."
        )
    t1 = PLANETS_DATA["earth"]["orbital_period_days"]
    t2 = PLANETS_DATA[planet_key]["orbital_period_days"]
    name = PLANETS_DATA[planet_key]["name"]
    s_days = round(1.0 / abs(1.0 / t1 - 1.0 / t2), 1)
    result = {
        "planet": name,
        "sidereal_period_earth_days": t1,
        "sidereal_period_planet_days": t2,
        "synodic_period_days": s_days,
        "synodic_period_years": round(s_days / 365.25, 2),
        "formula": "1/S = |1/T₁ − 1/T₂|",
        "formulas": [{"expr": "1/S = |1/T₁ − 1/T₂|", "desc": "синодичний період"}],
        "steps": [
            f"Крок 1: Сидеричний період Землі: T₁ = {t1} діб",
            f"Крок 2: Сидеричний період ({name}): T₂ = {t2} діб",
            f"Крок 3: 1/S = |1/{t1} − 1/{t2}|, звідси S = {s_days} діб",
        ],
        "glossary": [
            {"term": "T₁", "text": "сидеричний період Землі (повний оберт навколо Сонця, у добах)"},
            {"term": "T₂", "text": f"сидеричний період планети {name}"},
            {"term": "S", "text": "синодичний період: час між однаковими конфігураціями"},
        ],
        "explanation": f"{name} повертається до такого самого розташування відносно Землі й Сонця через {s_days} діб.",
    }
    if planet_key in INNER_PLANETS:
        r = PLANETS_DATA[planet_key]["semi_major_axis_au"] / PLANETS_DATA["earth"]["semi_major_axis_au"]
        result["greatest_elongation_deg"] = round(math.degrees(math.acos(r)), 1)
    return result


@app.get("/api/kepler/limits")
def kepler_limits():
    """Межі параметрів для повзунків."""
    return {
        "eccentricity": {"min": 0, "max": 0.9},
        "semi_major_axis_au": {"min": 0.3, "max": 32},
        "mu_sun": MU_SUN,
        "days_per_year": 365.25,
    }
    """
    Для кнопок біля повзунка часу:
    - direction='forward': наступна конфігурація (рух уперед у часі — ПРОТИ годинникової стрілки, кути зростають).
    - direction='backward': попередня конфігурація (рух назад у часі — ЗА годинниковою стрілкою, кути зменшуються).
    """
    planet_key = planet.lower()
    if planet_key == "earth" or planet_key not in PLANETS_DATA:
        raise HTTPException(
            status_code=400,
            detail="Вкажіть іншу планету: mercury, venus, mars, jupiter, saturn, uranus або neptune."
        )

    if direction not in ("forward", "backward"):
        raise HTTPException(
            status_code=400,
            detail="Параметр 'direction' має бути 'forward' або 'backward'."
        )

    # Кутові швидкості проти годинникової стрілки (градусів за добу)
    w_earth = 360.0 / PLANETS_DATA["earth"]["orbital_period_days"]
    w_planet = 360.0 / PLANETS_DATA[planet_key]["orbital_period_days"]
    w_rel = abs(w_planet - w_earth)

    is_inner = planet_key in INNER_PLANETS
    rel_angle = (planet_angle_deg - earth_angle_deg) % 360
    configs = _get_planet_configs(planet_key)
    eps = 0.5

    # При русі вперед у часі (проти годинникової):
    # - внутрішні планети швидші за Землю, тому rel_angle зростає
    # - зовнішні планети повільніші за Землю, тому rel_angle зменшується
    rel_increases = (is_inner and direction == "forward") or (not is_inner and direction == "backward")

    best_delta = 360.0
    target_config = ""

    for target_angle, config_name in configs:
        delta = (target_angle - rel_angle) % 360 if rel_increases else (rel_angle - target_angle) % 360
        if delta <= eps:
            delta += 360.0
        if delta < best_delta:
            best_delta = delta
            target_config = config_name

    days_step = best_delta / w_rel
    # forward (+1): кути зростають (проти годинникової)
    # backward (-1): кути зменшуються (за годинниковою)
    sign = 1.0 if direction == "forward" else -1.0

    new_earth_angle = (earth_angle_deg + sign * w_earth * days_step) % 360
    new_planet_angle = (planet_angle_deg + sign * w_planet * days_step) % 360
    planet_name = PLANETS_DATA[planet_key]["name"]
    t1 = PLANETS_DATA["earth"]["orbital_period_days"]
    t2 = PLANETS_DATA[planet_key]["orbital_period_days"]
    synodic_period_days = round(1.0 / abs((1.0 / t1) - (1.0 / t2)), 2)

    return {
        "planet": planet_name,
        "direction": direction,
        "earth_angle_deg": round(new_earth_angle, 2),
        "planet_angle_deg": round(new_planet_angle, 2),
        "configuration": target_config,
        "should_pause": True,
        "synodic_period_days": synodic_period_days,
        "formula": "1 / S = |1 / T₁ − 1 / T₂|",
        "steps": [
            "Формула: 1 / S = |1 / T₁ − 1 / T₂|",
            f"Крок 1: Сидеричний період Землі: T₁ = {t1} діб",
            f"Крок 2: Сидеричний період ({planet_name}): T₂ = {t2} діб",
            f"Крок 3: Синодичний період: 1 / S = |1 / {t1} − 1 / {t2}|, звідси S = {synodic_period_days} діб",
            f"Крок 4: Поворот до «{target_config}» на {round(best_delta, 1)}° займає {round(days_step, 1)} діб"
        ],
        "explanation": (
            f"T₁ і T₂ — сидеричні періоди Землі та планети {planet_name} (час повного оберту навколо Сонця, у добах), "
            f"S — синодичний період (час між однаковими конфігураціями, у добах). "
            f"Період можна рахувати і в роках чи секундах, головне — не змішувати одиниці в одній формулі."
        )
    }
