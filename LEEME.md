# Control de PQR · Alumbrado Público Mariquita
## Montaje en Firebase + Vercel

### Archivos
| Archivo | Para qué |
|---|---|
| `index.html` | La app completa |
| `firestore.rules` | Reglas de seguridad por rol |
| `api/kobo.js` | Función que trae las fallas de Kobo (botón "Traer fallas de Kobo") |
| `package.json` | Dependencia de la función (`jose`, para validar la sesión) |
| `firebase.json` | Solo si publica las reglas con Firebase CLI |

---

### 1. Firebase (plan gratuito Spark)
1. En https://console.firebase.google.com cree un proyecto nuevo, por ejemplo `pqr-alumbrado-mariquita`. Google Analytics no hace falta.
2. **Authentication → Comenzar → Correo electrónico/contraseña → Habilitar.**
3. **Authentication → Usuarios → Agregar usuario.** Cree los 3 usuarios con estos "correos" y la clave que quiera (mínimo 6 caracteres):
   - `director@pqr.local`
   - `administrativo@pqr.local`
   - `cuadrilla@pqr.local`

   No tienen que ser correos reales. En la app se entra escribiendo solo el cargo (`director`, `administrativo` o `cuadrilla`) y la clave. Como no son correos reales, la opción "olvidé mi clave" no funciona: si alguien la olvida, usted borra el usuario en **Authentication → Usuarios** y lo vuelve a crear con el mismo nombre y una clave nueva. El botón *Restablecer contraseña* de la consola no sirve aquí, porque envía un correo. Al recrearlo, el UID cambia: copie el nuevo UID, cree con él el documento en `usuarios` y borre el anterior.

   Copie el **UID** de cada uno.
4. **Firestore Database → Crear base de datos** en *modo producción*. Elija una región cercana, por ejemplo `southamerica-east1`.
5. **Firestore → Reglas.** Pegue el contenido de `firestore.rules` y dele **Publicar**.
6. **Firestore → Datos → Iniciar colección `usuarios`.** Cree un documento por usuario:
   - **ID del documento:** el UID de ese usuario.
   - Campo `rol` (string): `director`, `administrativo` o `cuadrilla`.
   - Campo `nombre` (string): por ejemplo `Robinson Gaitán`, `Brenda Ramírez`, `Cuadrilla`.
7. **Configuración del proyecto → Tus apps → Web (</>).** Registre la app y copie el objeto `firebaseConfig`. Péguelo arriba en `index.html`, en el bloque marcado *PEGUE AQUÍ*. Esa configuración es pública por diseño; la seguridad la dan las reglas.

### 2. Token de Kobo
1. Ingrese a https://kf.kobotoolbox.org con la cuenta dueña del formulario (`directoriluminaciones`).
2. Vaya a **Configuración de la cuenta → Seguridad → API Key** (o *Clave de API*) y cópiela.
3. **No la pegue en ningún archivo.** Va solo en las variables de Vercel (paso 3). Esa clave da acceso a toda la cuenta de Kobo.

### 3. Vercel
1. Suba la carpeta a un repositorio de GitHub e impórtelo en https://vercel.com/new, o use `vercel` desde la terminal dentro de la carpeta.
2. **Settings → Environment Variables**, para Production:
   - `KOBO_TOKEN`: la clave del paso 2
   - `KOBO_ASSET`: `ajikd7XddUvZ6ukiWqyLdn`
   - `FIREBASE_PROJECT_ID`: el `projectId` de su configuración de Firebase
3. **Redeploy** para que tome las variables.
4. De vuelta en Firebase: **Authentication → Configuración → Dominios autorizados → Agregar dominio.** Agregue el dominio de Vercel, por ejemplo `pqr-alumbrado.vercel.app`.

### 4. Prueba antes de entregarla al equipo
- [ ] Entrar como director: se ve el Tablero.
- [ ] Radicar una PQR con "LED": queda con la etiqueta **Grúa** y el vencimiento correcto.
- [ ] **Traer fallas de Kobo:** entran como `REC-2026-###`. Al tocarlo otra vez no se duplican.
- [ ] Programar una PQR (pestaña Programar) y crear una jornada (pestaña Grúa).
- [ ] Entrar como cuadrilla desde el celular: solo se ve **Programadas**. Marcar **Atendida**.
- [ ] Entrar como Brenda: radica y edita, pero **no** puede programar.

### 5. En el celular de la cuadrilla
Abrir la dirección de Vercel en Chrome → menú ⋮ → **Agregar a la pantalla principal**. Queda como una app. Si se va la señal, lo que marquen se guarda y se sube cuando vuelva la conexión. Para radicar sí se necesita conexión.

### Cómo funciona
- **Ciclo:** Recibida → Programada → Atendida. Salidas: No solucionada (vuelve al director), Trasladada o Anulada.
- **Vencimiento en días hábiles:** sin fines de semana ni festivos de Colombia, que la app calcula sola para cualquier año.
  - PQR: según el tipo. 15 días por regla general, 10 para documentos o información y 30 para consultas.
  - Fallas de recorrido: 5 días, o 15 si son LED.
  - Todos los plazos se cambian en **Configuración**.
- **Radicados:** `PQR-AAAA-###` para las de ciudadanos y `REC-AAAA-###` para las fallas de recorrido nocturno.
- **Permisos:**
  - El **director** programa, arma las jornadas de grúa, anula, traslada y configura.
  - **Brenda** radica y edita, y puede marcar atendida o no solucionada.
  - La **cuadrilla** solo ve lo programado y lo marca como atendido o no solucionado.
