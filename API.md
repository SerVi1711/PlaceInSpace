# API.md — Документація бекенду Place in Space

---

## 1. Службові ендпоїнти

* **`GET /`** — перевірка роботи сервера.
  * **Відповідь:** `{"status": "ok", "message": "Сервер Place in Space працює!"}`
* **`GET /api/hello`** — тест зв'язку з фронтендом.
  * **Відповідь:** `{"message": "Привіт від бекенду!"}`
* **`GET /api/kepler/limits`** — межі параметрів для повзунків та полів.
  * **Відповідь:** `{"eccentricity": {"min": 0, "max": 0.9}, "semi_major_axis_au": {"min": 0.3, "max": 32}, "mu_sun": 887.128, "days_per_year": 365.25}`

---

## 2. Дані планет

* **`GET /api/planets`** — словник усіх 8 планет (`mercury`, `venus`, `earth`, `mars`, `jupiter`, `saturn`, `uranus`, `neptune`).
* **`GET /api/planets/{planet_id}`** — дані однієї планети за її англійським ключем (`404`, якщо не знайдено).
  * **Приклад запиту:** `/api/planets/mars`
  * **Формат відповіді:**
    ```json
    {
      "name": "Марс",
      "semi_major_axis_au": 1.524,
      "eccentricity": 0.094,
      "orbital_period_years": 1.881,
      "orbital_period_days": 687.0,
      "mean_velocity_kms": 24.1,
      "diameter_km": 6792,
      "mass_10_24_kg": 0.642,
      "density_kg_m3": 3933,
      "moons_count": 2,
      "mean_temp_c": -65
    }
    ```

---

## 3. Закони Кеплера та швидкість

### 1-й закон Кеплера (геометрія еліпса)
* **Запит:** `GET /api/kepler/ellipse?a=1.5&e=0.45` (`a > 0`, `0 <= e <= 0.9`)
* **Формат відповіді:**
  ```json
  {
    "semi_major_axis_a": 1.5,
    "semi_minor_axis_b": 1.3395,
    "eccentricity_e": 0.45,
    "sun_offset_c": 0.675,
    "perihelion_au": 0.825,
    "aphelion_au": 2.175,
    "orbit_points": [{"x": 0.825, "y": 0.0}],
    "formula": "b = a · √(1 − e²)",
    "formulas": [{"expr": "b = a · √(1 − e²)", "desc": "мала піввісь еліпса"}],
    "steps": ["Крок 1: Обчислюємо малу піввісь еліпса: b = 1.5 · √(1 − 0.45²) = 1.3395 а.о."],
    "explanation": "За 1-м законом Кеплера орбіта планети є еліпсом..."
  }
  ```
  *(Примітка: `orbit_points` містить 100 точок, `formulas` — 4 об'єкти, `steps` — 4 кроки).*

### 2-й закон Кеплера (площа секторів та швидкості)
* **Запит:** `GET /api/kepler/second-law?angle_deg=120&e=0.45&sectors=4&days=30&a=1.5`
* **Формат відповіді:**
  ```json
  {
    "sector_area_au2": 0.282,
    "distance_r_au": 1.5435,
    "sectors_count": 4,
    "formula_text": "A₁ = A₂ = ... = A4 = 0.282 а.о.²",
    "formulas": [{"expr": "A = ½ · r² · Δθ", "desc": "площа сектора, який замітає радіус-вектор"}],
    "perihelion_au": 0.825,
    "aphelion_au": 2.175,
    "velocity_perihelion_kms": 39.48,
    "velocity_aphelion_kms": 14.98,
    "steps": ["Крок 1: Знаходимо повну площу еліпса: S = π · 1.5 · 1.3395 = 6.3122 а.о.²"],
    "explanation": "За кожні 30 діб радіус-вектор планети замітає однакову площу...",
    "velocity_note": "У перигелії відстань менша (r_p = 0.825 а.о.)..."
  }
  ```
  *(Примітка: `formulas` містить 8 об'єктів, `steps` — 10 кроків).*

### 3-й закон Кеплера (періоди двох планет)
* **Запит:** `GET /api/kepler/periods?a1=1.0&a2=1.52` (`a1 > 0`, `a2 > 0`)
* **Формат відповіді:**
  ```json
  {
    "formula": "T = √(a³)  (лише для тіл навколо Сонця: T — у земних роках, a — в а.о.)",
    "formula_simplified": "T² = a³",
    "formula_general": "T² / a³ = 4π² / (G · (M + m))",
    "formulas": [{"expr": "T² = a³", "desc": "спрощений запис..."}],
    "planet1": {"radius_au": 1.0, "period_years": 1.0, "steps": ["Крок 1: ..."]},
    "planet2": {"radius_au": 1.52, "period_years": 1.874, "steps": ["Крок 1: ..."]},
    "comparison": "Період другої планети у 1.874 разів більший за період першої..."
  }
  ```

### Миттєва орбітальна швидкість (vis-viva)
* **Запит:** `GET /api/kepler/velocity?angle_deg=0&a=1.5&e=0.45&planet=earth` *(якщо передано `planet`, `a` та `e` беруться автоматично)*
* **Формат відповіді:**
  ```json
  {
    "planet": "Земля",
    "angle_deg": 0.0,
    "distance_r_au": 0.983,
    "velocity_kms": 30.29,
    "formula": "v = √(μ · (2/r − 1/a))",
    "formulas": [{"expr": "v = √(μ · (2/r − 1/a))", "desc": "рівняння vis-viva..."}],
    "steps": ["Крок 1: ...", "Крок 2: ..."],
    "explanation": "(Земля) На куті 0.0° планета знаходиться на відстані 0.983 а.о...."
  }
  ```

---

## 4. Конфігурації планет відносно Землі
*(Усі ендпоїнти приймають `planet`, крім `earth`. Кути — проти годинникової стрілки).*

### Перевірка конфігурації (автопауза)
* **Запит:** `GET /api/planets/configurations/check?planet=mars&earth_angle_deg=10&planet_angle_deg=10.5&tolerance_deg=1.5`
* **Формат відповіді:**
  ```json
  {
    "planet": "Марс",
    "configuration": "Протистояння",
    "should_pause": true,
    "explanation": "Марс та Земля увійшли в конфігурацію «Протистояння»..."
  }
  ```
  *(Якщо конфігурації немає: `"configuration": null, "should_pause": false`, без `explanation`).*

### Перемотка до сусідньої конфігурації
* **Запит:** `GET /api/planets/configurations/step?planet=mars&earth_angle_deg=0&planet_angle_deg=45&direction=forward` (`direction`: `forward` або `backward`)
* **Формат відповіді:**
  ```json
  {
    "planet": "Марс",
    "direction": "forward",
    "earth_angle_deg": 96.26,
    "planet_angle_deg": 96.26,
    "configuration": "Протистояння",
    "should_pause": true,
    "explanation": "Перехід до конфігурації «Протистояння» (Марс) зайняв 97.7 діб."
  }
  ```

### Синодичний період та словник термінів
* **Запит:** `GET /api/planets/configurations/synodic?planet=venus`
* **Формат відповіді:**
  ```json
  {
    "planet": "Венера",
    "sidereal_period_earth_days": 365.2,
    "sidereal_period_planet_days": 224.7,
    "synodic_period_days": 583.9,
    "synodic_period_years": 1.6,
    "formula": "1/S = |1/T₁ − 1/T₂|",
    "formulas": [{"expr": "1/S = |1/T₁ − 1/T₂|", "desc": "синодичний період..."}],
    "steps": ["Крок 1: ...", "Крок 2: ..."],
    "glossary": [{"term": "T₁", "text": "сидеричний період Землі..."}],
    "explanation": "Венера повертається до такого самого розташування...",
    "greatest_elongation_deg": 43.7
  }
  ```
  *(Поле `greatest_elongation_deg` повертається лише для `mercury` та `venus`).*
