import { HttpErrorResponse } from '@angular/common/http';
import { getEntrySaveErrorMessage } from './entry-save-error';

describe('getEntrySaveErrorMessage', () => {
  it('explains which entry values the server rejected', () => {
    const error = new HttpErrorResponse({
      status: 400,
      error: {
        message: [
          'producto must be longer than or equal to 1 characters',
          'cantidad must be a positive number'
        ]
      }
    });

    const message = getEntrySaveErrorMessage(error, 'create');

    expect(message).toContain('Agrega productos válidos');
    expect(message).toContain('cantidad debe ser mayor que 0');
  });

  it('explains when the server cannot be reached', () => {
    const error = new HttpErrorResponse({ status: 0 });

    expect(getEntrySaveErrorMessage(error, 'create')).toContain('No hay conexión con el servidor');
  });

  it('distinguishes a server error from invalid form data', () => {
    const error = new HttpErrorResponse({ status: 500 });

    expect(getEntrySaveErrorMessage(error, 'update')).toContain('error interno (HTTP 500)');
  });

  it('preserves explicit business-rule messages from the API', () => {
    const error = new HttpErrorResponse({
      status: 400,
      error: { message: 'Para marcar la entrada como ingresada al ERP, complete los datos.' }
    });

    expect(getEntrySaveErrorMessage(error, 'create'))
      .toContain('complete los datos');
  });
});
