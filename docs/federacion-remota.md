# Federación distribuida: cuatro motores en cuatro computadoras

La Parte 2 pide unir bases de datos que viven en computadoras distintas. Aquí cada caja guarda sus datos en **un motor
distinto y en una computadora distinta**, y Trino (que corre en el servidor) los consulta como si fueran una sola base.
Las computadoras no tienen que estar en la misma red: se unen con una **red privada virtual (Tailscale)**.

| Nodo | Computadora | Motor | Caja | Puerto | Archivo |
|---|---|---|---|---|---|
| 1 | Servidor (Debian) | MariaDB 11 | GIMSA, y el sistema completo | (interno) | `infra/docker-compose.yml` |
| 2 | Computadora de Sarahi | PostgreSQL 17 | Aceros del Norte | 5432 | `infra/nodos/postgres.yml` |
| 3 | Computadora del compañero A | ClickHouse 26.10 | Transportes del Bravo | 8123 | `infra/nodos/clickhouse.yml` |
| 4 | Computadora del compañero B | MySQL 8.4 | Lácteos de la Laguna | 3306 | `infra/nodos/mysql.yml` |

Trino corre en el servidor (siempre encendido). Para usarlo todo en una sola computadora (desarrollo), ver el final.

## 1. Red privada con Tailscale (una vez, en las 4 computadoras)

Tailscale crea una red privada entre equipos aunque estén en casas distintas, y cifra el tráfico. Es gratis para uso personal.

1. Una persona (Sarahi) crea una cuenta en tailscale.com e instala Tailscale en su computadora.
2. En el panel de Tailscale, **Users → Invite external users**, invita a los dos compañeros por correo; cada uno acepta e instala Tailscale.
3. El servidor Debian: `curl -fsSL https://tailscale.com/install.sh | sh` y luego `sudo tailscale up` (abre un enlace para autorizarlo).
4. En cada computadora, la dirección privada se ve con `tailscale ip -4` (algo como `100.64.12.7`). **Apúntalas**: son las que usará Trino.
5. Comprobación: desde el servidor, `tailscale ping <dirección de otra computadora>` debe responder.

Los puertos de las bases de datos **no se abren al internet ni al router**: solo se ven dentro de esta red privada.

## 2. Cada nodo (en la computadora que lo hospeda)

Hace falta Docker (Docker Desktop en Windows) y el repositorio clonado (solo se usa su carpeta `infra`).

```powershell
git clone https://github.com/Sarahi-I22050355/caja-comun.git
cd caja-comun
```

Crear un archivo `.env` en esa carpeta con **dos** líneas (la contraseña larga y la dirección privada de esa computadora):

```
FEDERACION_POSTGRES_PASSWORD=<contraseña larga>      # o FEDERACION_CLICKHOUSE_PASSWORD / FEDERACION_MYSQL_PASSWORD según el motor
NODO_IP=100.64.12.7                                  # la dirección de tailscale ip -4 de ESTA computadora
```

Y levantar su motor (cambia `postgres` por `clickhouse` o `mysql` según el nodo):

```powershell
docker compose --env-file .env -f infra/nodos/postgres.yml up -d
```

Con `NODO_IP` el puerto solo queda publicado en la dirección privada. Windows puede preguntar si permite la conexión: aceptar para
redes **privadas**. Se comprueba desde el servidor: `nc -vz <dirección> <puerto>` debe decir `succeeded`.

**Si el puerto ya está ocupado** (Docker responde `ports are not available`, por ejemplo con un MySQL o PostgreSQL ya instalado en
Windows), se elige otro en el mismo `.env` con `NODO_PUERTO=<otro>` (se usó 5433 para PostgreSQL y 13306 para MySQL), y el servidor
lo indica con `FEDERACION_<MOTOR>_PORT` (ver el apartado 3). Si cambia la dirección de Tailscale de un nodo, se actualiza `NODO_IP`, se corre
otra vez `up -d` en el nodo, y se corrige `FEDERACION_<MOTOR>_HOST` en el servidor.

Para que no falle el día de la revisión: desactivar la suspensión de la computadora, dejar **Docker Desktop** abierto (o activar "iniciar
al arrancar") y no apagarla. Los contenedores se reinician solos (`restart: unless-stopped`).

## 3. El servidor (Trino)

En el `.env` del servidor se ponen las direcciones privadas y las **mismas contraseñas** que en cada nodo:

```
FEDERACION_POSTGRES_HOST=<dirección tailscale del nodo 2>
FEDERACION_POSTGRES_PASSWORD=<la misma que en el nodo>
FEDERACION_CLICKHOUSE_HOST=<dirección tailscale del nodo 3>
FEDERACION_CLICKHOUSE_PASSWORD=<la misma>
FEDERACION_MYSQL_HOST=<dirección tailscale del nodo 4>
FEDERACION_MYSQL_PASSWORD=<la misma>
# solo si algún nodo usa un puerto distinto del estándar (5432, 8123, 3306):
FEDERACION_POSTGRES_PORT=5433
FEDERACION_MYSQL_PORT=13306
```

Trino lee estas variables al arrancar: después de cambiar el `.env`, hay que volver a correr `distribuido --prod`.

Luego, con los tres nodos encendidos:

```bash
bash scripts/federacion.sh distribuido --prod     # levanta solo Trino (y crea el usuario de solo lectura de MariaDB)
bash scripts/federacion.sh cargar                 # copia cada caja al motor de su computadora, a través de la red privada
bash scripts/federacion.sh verificar              # compara las consultas federadas contra MariaDB
```

Si algún nodo no responde, la carga y las consultas fallan con un mensaje claro de Trino (la pantalla muestra
"La federación respondió con un error"): revisar que ese nodo esté encendido y que su dirección y contraseña sean las correctas.

## 4. Seguridad

- Las bases solo escuchan en la dirección privada de Tailscale; nada se publica en el router ni en internet.
- Cada motor tiene una contraseña larga distinta, y Trino la recibe por variables de entorno (no están en el repositorio).
- Trino entra a MariaDB con un usuario de **solo lectura**. En los otros nodos escribe solo en sus propias tablas, durante la carga.
- A los motores remotos **no se copian RFC, CLABE ni sueldos**: solo el mínimo que piden las consultas.
- En Tailscale se puede limitar con una ACL que solo el servidor llegue a los puertos de las bases.

## 5. Todo en una sola computadora (desarrollo y pruebas)

Sin red privada, los cuatro motores corren como contenedores locales junto con Trino:

```powershell
scripts/federacion.ps1 iniciar       # o scripts/federacion.sh iniciar
scripts/federacion.ps1 verificar
```

Equivale a `docker compose --profile federation --profile nodos-locales up -d`. Los datos y las consultas son exactamente los mismos.
