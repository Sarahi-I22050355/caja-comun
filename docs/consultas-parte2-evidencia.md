# Parte 2: evidencia de equivalencia

Resultado de scripts/federacion.ps1 verificar el 2026-12-02 21:56 (hora local).
Cada consulta federada (docs/consultas-parte2.sql, Trino sobre MariaDB + PostgreSQL + ClickHouse) se compara fila por fila
con la misma consulta directa sobre MariaDB (docs/consultas-parte2-mariadb.sql). "idéntico" significa que ambos
conjuntos de filas son exactamente iguales, con las mismas columnas. Los tiempos son los medidos en esta corrida.

| Motor | Cajas | Ahorradores | Movimientos |
|---|---|---:|---:|
| MariaDB | Caja de Ahorro GIMSA | 60 | 3032 |
| PostgreSQL | Caja de Ahorro Aceros del Norte | 25 | 1381 |
| MySQL | Caja de Ahorro Lácteos de la Laguna | 12 | 617 |
| ClickHouse | Caja de Ahorro Transportes del Bravo | 15 | 847 |

| Consulta | Año | Filas federada | Filas MariaDB | Resultado | Federada (ms) | MariaDB (ms) |
|---|---|---:|---:|---|---:|---:|
| Q1 | — | 112 | 112 | idéntico | 597 | 13 |
| Q2 | — | 7 | 7 | idéntico | 418 | 2 |
| Q3 | — | 112 | 112 | idéntico | 385 | 2 |
| Q4 | 2023 | 10 | 10 | idéntico | 925 | 4 |
| Q4 | 2024 | 16 | 16 | idéntico | 751 | 1 |
| Q5 | 2023 | 108 | 108 | idéntico | 1682 | 24 |
| Q5 | 2024 | 112 | 112 | idéntico | 1108 | 26 |
