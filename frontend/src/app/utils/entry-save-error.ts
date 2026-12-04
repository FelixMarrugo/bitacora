import { HttpErrorResponse } from '@angular/common/http';

export type EntrySaveOperation = 'create' | 'update';

export function getEntrySaveErrorMessage(
  error: unknown,
  operation: EntrySaveOperation
): string {
  const verb = operation === 'create' ? 'guardar' : 'actualizar';
  const failure = `No se pudo ${verb} la entrada.`;

  if (!(error instanceof HttpErrorResponse)) {
    return error instanceof Error && error.message
      ? `${failure} ${error.message}`
      : failure;
  }

  if (error.status === 0) {
    return `${failure} No hay conexión con el servidor. Verifica que el backend esté activo e inténtalo nuevamente.`;
  }
  if (error.status === 401) {
    return `${failure} Tu sesión expiró; inicia sesión nuevamente.`;
  }
  if (error.status === 403) {
    return `${failure} Tu usuario no tiene permisos para esta operación.`;
  }
  if (error.status >= 500) {
    return `${failure} El servidor encontró un error interno (HTTP ${error.status}). Inténtalo más tarde o contacta al administrador.`;
  }

  const body: unknown = error.error;
  const responseMessage = body !== null && typeof body === 'object' && 'message' in body
    ? body.message
    : undefined;

  if (error.status === 400 && Array.isArray(responseMessage)) {
    const messages = [...new Set(
      responseMessage
        .filter((message): message is string => typeof message === 'string')
        .map(formatValidationMessage)
    )];
    return messages.length > 0
      ? `${failure} Revisa los datos: ${messages.join(' ')}`
      : `${failure} El servidor rechazó los datos enviados. Revisa los campos obligatorios y sus formatos.`;
  }

  if (typeof responseMessage === 'string' && responseMessage.trim()) {
    return `${failure} ${responseMessage}`;
  }
  if (error.status === 404) {
    return `${failure} No se encontró el recurso solicitado. Actualiza la página e inténtalo nuevamente.`;
  }
  if (error.status === 409) {
    return `${failure} Los datos entran en conflicto con un registro existente. Revisa la orden de compra.`;
  }

  return `${failure} El servidor respondió con el código HTTP ${error.status}.`;
}

function formatValidationMessage(message: string): string {
  const normalized = message.toLocaleLowerCase();

  if (normalized.includes('fecha')) {
    return 'La fecha debe estar completa y tener un formato válido.';
  }
  if (normalized.includes('hora')) {
    return 'La hora debe estar completa y tener el formato HH:MM o HH:MM:SS.';
  }
  if (normalized.includes('proveedor')) {
    return 'Selecciona un proveedor válido del catálogo.';
  }
  if (normalized.includes('cantidad')) {
    return 'Cada cantidad debe ser mayor que 0 y tener hasta 3 decimales.';
  }
  if (normalized.includes('producto') || normalized.includes('productos')) {
    return 'Agrega productos válidos y no repitas el mismo producto.';
  }
  if (normalized.includes('consecutivoerp')) {
    return 'Completa el consecutivo de entrada al ERP.';
  }
  if (normalized.includes('numerofacturas')) {
    return 'Completa el número o la referencia de las facturas.';
  }
  if (normalized.includes('ordencompra')) {
    return 'La orden de compra no puede superar 120 caracteres.';
  }

  return 'Uno o más campos tienen un tipo o formato no válido.';
}
