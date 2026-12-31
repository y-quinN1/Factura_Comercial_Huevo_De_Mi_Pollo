# Factura El Huevo de mi Pollo

Aplicación móvil y web de facturación comercial desarrollada con **React + Vite**
y empaquetada para Android con **Capacitor + SQLite**.

## Funciones

- Crear facturas con cliente, productos, cantidades, precios y descuento.
- Revisar la factura, confirmarla y generar el PDF
  (en Android se abre el menú **Compartir**: WhatsApp, correo, Drive, imprimir...).
- Historial de facturas con búsqueda por número, cliente o fecha.
- Administración de clientes y productos.
- Configuración local de los datos del negocio y del próximo número de factura.

## Almacenamiento

| Plataforma | Dónde se guardan los datos |
| ---------- | -------------------------- |
| Android    | SQLite (`src/services/database.js`) |
| Navegador  | localStorage (`src/services/storage.js`) |

Las páginas **solo** deben usar `src/services/data.js`, que elige
automáticamente el almacenamiento correcto y devuelve siempre el mismo formato.

## Estructura

```
src/
  components/   Header y Modal reutilizables
  pages/        Pantallas de la aplicación
  services/     data.js (capa única), database.js, storage.js, pdf.js
  style/        variables.css, layout.css, factura.css
  utils/        cálculos, formato de moneda y numeración de facturas
```

## Comandos

```bash
npm install          # instalar dependencias
npm run dev          # probar en el navegador
npm run lint         # revisar el código
npm run build        # generar la versión de producción (dist/)
```

## Generar la app de Android

```bash
npm run android      # build + sincronizar con el proyecto android/
npx cap open android # abrir en Android Studio y generar el APK
```

Cada vez que cambies código de `src/` debes volver a ejecutar `npm run android`.

## Licencia

Copyright © 2026 **y-quinN1**. Todos los derechos reservados.
Consulta el archivo [LICENSE](./LICENSE) para más detalles.
