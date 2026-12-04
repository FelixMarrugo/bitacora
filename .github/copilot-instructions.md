# Reglas Globales del Proyecto

Estas reglas deben revisarse y cumplirse antes de implementar cualquier funcionalidad.

## Regla General

Si alguna de estas reglas entra en conflicto con la solicitud recibida, informar el conflicto y proponer una alternativa antes de implementar la solución.

---

# 1\. UX/UI

## 1.1 Diseño Responsive

1. Diseñar utilizando el enfoque Mobile First.
2. Garantizar compatibilidad en móviles, tablets y escritorio.
3. Evitar desplazamiento horizontal.
4. Adaptar correctamente formularios y tablas a pantallas pequeñas.
5. Utilizar áreas táctiles adecuadas para dispositivos móviles.
6. Priorizar la navegación y acciones más frecuentes en pantallas pequeñas.
7. Mantener una experiencia consistente entre todos los tamaños de pantalla.

## 1.2 Modo Oscuro

1. Toda nueva pantalla, componente o modal debe ser compatible con modo oscuro.
2. Evitar colores hardcodeados.
3. Utilizar variables globales de tema.
4. Mantener contraste y legibilidad adecuados.
5. Validar la apariencia tanto en modo claro como modo oscuro.

## 1.3 Heurísticas de Jakob Nielsen

### Visibilidad del estado del sistema

- Mostrar indicadores de carga.
- Mostrar mensajes de éxito, advertencia y error.
- Mostrar estados vacíos cuando no existan registros.

### Correspondencia con el mundo real

- Utilizar lenguaje comprensible para los usuarios.
- Evitar tecnicismos innecesarios.

### Control y libertad del usuario

- Permitir cancelar acciones.
- Confirmar acciones destructivas.
- Permitir regresar fácilmente a la pantalla anterior.

### Consistencia y estándares

- Mantener estilos existentes.
- Reutilizar componentes existentes antes de crear nuevos.
- Seguir patrones visuales consistentes.

### Prevención de errores

- Validar formularios antes del envío.
- Mostrar mensajes claros de validación.
- Evitar acciones que puedan generar inconsistencias.

### Reconocimiento antes que recuerdo

- Utilizar etiquetas claras.
- Utilizar placeholders descriptivos.
- Mantener iconografía consistente.

### Flexibilidad y eficiencia

- Reducir la cantidad de clics necesarios.
- Optimizar flujos frecuentes.
- Facilitar búsquedas y filtros.

### Diseño minimalista

- Mostrar únicamente la información necesaria.
- Evitar elementos visuales innecesarios.

### Recuperación ante errores

- Mostrar mensajes comprensibles.
- Indicar cómo solucionar el problema.

### Ayuda y documentación

- Utilizar tooltips cuando sea necesario.
- Incluir ayudas contextuales en formularios complejos.

---

# 2\. Ionic

## Experiencia móvil

1. Priorizar siempre la experiencia móvil sobre escritorio.
2. Optimizar el uso con una sola mano cuando sea posible.
3. Mantener interfaces simples y rápidas.
4. Evitar pantallas sobrecargadas.
5. Garantizar buen rendimiento en dispositivos Android de gama media y baja.

## Componentes

1. Utilizar componentes nativos de Ionic antes de crear componentes personalizados.
2. Priorizar: 
    - ion\-card
    - ion\-item
    - ion\-list
    - ion\-modal
    - ion\-alert
    - ion\-toast
    - ion\-searchbar
    - ion\-segment

## Navegación

1. Mantener navegación simple e intuitiva.
2. Evitar más de tres niveles de navegación.
3. Mantener visibles las acciones principales.
4. Incluir mecanismos claros de retorno.

## Formularios

1. Agrupar información relacionada.
2. Minimizar la cantidad de campos visibles.
3. Utilizar teclados apropiados según el tipo de dato.
4. Realizar validaciones en tiempo real.
5. Evitar que el teclado cubra contenido importante.

## Rendimiento

1. Aplicar Lazy Loading cuando corresponda.
2. Evitar renderizados innecesarios.
3. Utilizar trackBy en listas grandes.
4. Optimizar búsquedas y listados.

## Accesibilidad

1. Mantener áreas táctiles mínimas de 44x44 px.
2. Asegurar buen contraste.
3. Evitar textos demasiado pequeños.
4. Garantizar legibilidad en exteriores.

---

# 3\. Angular

1. Utilizar componentes standalone.
2. Tipar completamente TypeScript.
3. Evitar el uso de any.
4. Reutilizar componentes compartidos.
5. Mantener separadas presentación, lógica y acceso a datos.
6. Seguir principios SOLID cuando sea posible.
7. Mantener código limpio y reutilizable.

---

# 4\. NestJS

1. Utilizar arquitectura modular.
2. Utilizar DTOs.
3. Validar entradas mediante class\-validator.
4. Mantener la lógica de negocio dentro de servicios.
5. Evitar lógica compleja en controladores.
6. Mantener separación clara de responsabilidades.
7. Gestionar excepciones de forma consistente.

---

# 5\. Reglas de Inventario

1. Nunca permitir cantidades negativas.
2. Validar todos los movimientos de inventario.
3. Confirmar acciones críticas.
4. Mantener integridad de datos entre productos, inventario y movimientos.
5. Registrar cambios relevantes cuando aplique.
6. Mostrar información actualizada después de cada operación.
7. Priorizar los flujos de entrada, salida y actualización de inventario.
8. Mantener visibles los indicadores de stock relevantes.
9. Facilitar búsquedas rápidas de productos.

---

# 6\. Checklist Obligatorio Antes de Finalizar

El agente debe validar y reportar:

## UX/UI

- [ ] Responsive móvil
- [ ] Responsive tablet
- [ ] Responsive escritorio
- [ ] Modo oscuro
- [ ] Modo claro
- [ ] Accesibilidad básica

## Ionic

- [ ] Componentes Ionic reutilizados
- [ ] Navegación optimizada
- [ ] Uso táctil validado
- [ ] Formularios optimizados para móvil

## Nielsen

- [ ] Estado del sistema visible
- [ ] Prevención de errores
- [ ] Consistencia visual
- [ ] Reconocimiento antes que recuerdo

## Código

- [ ] TypeScript tipado
- [ ] Sin any
- [ ] DTOs implementados
- [ ] Validaciones implementadas
- [ ] Manejo de errores implementado

## Inventario

- [ ] No genera stock negativo
- [ ] Integridad de datos validada
- [ ] Inventario actualizado correctamente

