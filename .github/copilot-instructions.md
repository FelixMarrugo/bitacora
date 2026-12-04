# Reglas globales del proyecto

Estas reglas deben revisarse y cumplirse antes de implementar cualquier funcionalidad.

## 1. UX/UI

### 1.1 Diseño responsive

1. Asegurar que todo desarrollo funcione correctamente en móvil, tablet y escritorio.
2. Aplicar el enfoque *mobile first*.
3. Evitar el desplazamiento horizontal.
4. Adaptar los formularios a pantallas pequeñas.
5. Usar botones con un área táctil adecuada.

### 1.2 Modo oscuro

1. Asegurar que toda nueva pantalla, componente o modal sea compatible con el modo oscuro.
2. Evitar colores fijos.
3. Utilizar las variables globales del tema.
4. Verificar el contraste y la legibilidad.

### 1.3 Heurísticas de Jakob Nielsen

1. **Visibilidad del estado del sistema**
   - Mostrar indicadores de carga.
   - Mostrar mensajes de éxito y error.
   - Mostrar estados vacíos.
2. **Correspondencia con el mundo real**
   - Usar nombres comprensibles para usuarios operativos.
   - Evitar términos técnicos innecesarios.
3. **Control y libertad del usuario**
   - Permitir cancelar acciones.
   - Confirmar las eliminaciones.
4. **Consistencia**
   - Mantener estilos, colores y comportamientos existentes.
   - Reutilizar componentes antes de crear nuevos.
5. **Prevención de errores**
   - Validar formularios antes de enviarlos.
   - Mostrar mensajes claros.
6. **Reconocimiento antes que recuerdo**
   - Utilizar placeholders, etiquetas e iconografía consistente.
7. **Flexibilidad y eficiencia**
   - Minimizar clics.
   - Optimizar los flujos frecuentes.
8. **Diseño minimalista**
   - Evitar elementos innecesarios.
   - Priorizar la información relevante.
9. **Ayuda para reconocer y recuperarse de errores**
   - Mostrar mensajes claros.
   - Indicar cómo solucionar el problema.
10. **Ayuda y documentación**
    - Usar tooltips cuando sea necesario.
    - Incluir textos de ayuda en formularios complejos.

## 2. Angular

1. Utilizar componentes standalone.
2. Tipar completamente el código TypeScript. 
3. Evitar `any`.
4. Reutilizar componentes compartidos.
5. Mantener separadas la presentación y la lógica.

![alt text](image-1.png)

## 3. NestJS

1. Seguir una arquitectura modular.
2. Utilizar DTOs.
3. Validar entradas con `class-validator`.
4. Mantener la lógica de negocio en los servicios.
5. Evitar lógica compleja en los controladores.

## 4. Validaciones antes de finalizar

1. Diseño responsive.
2. Compatibilidad con el modo oscuro.
3. Accesibilidad básica.
4. Cumplimiento de las heurísticas de Nielsen.
5. Validaciones.
6. Manejo de errores.
7. Tipado TypeScript.
8. Consistencia visual.
