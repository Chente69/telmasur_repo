# AutenticacinApi

All URIs are relative to *http://localhost:3000*

|Method | HTTP request | Description|
|------------- | ------------- | -------------|
|[**cerrarSesion**](#cerrarsesion) | **POST** /api/v1/autenticacion/cerrar-sesion | Cierra la sesión actual|
|[**iniciarSesion**](#iniciarsesion) | **POST** /api/v1/autenticacion/iniciar-sesion | Inicia sesión con correo y contraseña|
|[**renovarSesion**](#renovarsesion) | **POST** /api/v1/autenticacion/renovar | Renueva el token de acceso|

# **cerrarSesion**
> cerrarSesion()

Revoca la familia de tokens de la cookie presentada y expira ambas cookies. Responde 204 aunque la cookie ya no fuera válida: cerrar sesión es idempotente.  Solo afecta a esta sesión. Las demás sesiones del mismo usuario siguen abiertas, y el token de acceso ya emitido continúa siendo válido hasta su expiración natural (25 minutos como máximo). 

### Example

```typescript
import {
    AutenticacinApi,
    Configuration
} from './api';

const configuration = new Configuration();
const apiInstance = new AutenticacinApi(configuration);

let xCSRFToken: string; //Valor de la cookie `csrf_token`; si falta o no coincide, 403. (default to undefined)

const { status, data } = await apiInstance.cerrarSesion(
    xCSRFToken
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **xCSRFToken** | [**string**] | Valor de la cookie &#x60;csrf_token&#x60;; si falta o no coincide, 403. | defaults to undefined|


### Return type

void (empty response body)

### Authorization

[cookieRenovacion](../README.md#cookieRenovacion)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/problem+json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**204** | Sesión cerrada o ya cerrada. |  * Set-Cookie - Ambas cookies se envían expiradas (&#x60;Max-Age&#x3D;0&#x60;). <br>  |
|**403** | Rol insuficiente, &#x60;Origin&#x60; no permitido, CSRF ausente o discordante, o cambio obligatorio pendiente.  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **iniciarSesion**
> SesionIniciada iniciarSesion(credenciales)

Devuelve un token de acceso y deja las cookies `renovacion` y `csrf_token`.  La respuesta 401 es **idéntica** en los cuatro casos: correo inexistente, contraseña incorrecta, cuenta inactiva y cuenta bloqueada. No se revela cuál ocurrió, ni siquiera al titular de la cuenta.  Tras tres fallos consecutivos la cuenta queda bloqueada 15 minutos; el bloqueo no cambia la respuesta. Un inicio correcto reinicia el contador y borra el bloqueo. 

### Example

```typescript
import {
    AutenticacinApi,
    Configuration,
    Credenciales
} from './api';

const configuration = new Configuration();
const apiInstance = new AutenticacinApi(configuration);

let credenciales: Credenciales; //

const { status, data } = await apiInstance.iniciarSesion(
    credenciales
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **credenciales** | **Credenciales**|  | |


### Return type

**SesionIniciada**

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json, application/problem+json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Sesión iniciada. Se emiten token de acceso y ambas cookies. |  * Set-Cookie - Ambas cookies se envían expiradas (&#x60;Max-Age&#x3D;0&#x60;). <br>  |
|**401** | Correo inexistente, contraseña incorrecta, cuenta inactiva o cuenta bloqueada. Los cuatro casos producen esta misma respuesta.  |  -  |
|**422** | Entrada mal formada, contraseña que no cumple la política o contraseña actual incorrecta. Incluye la lista de criterios incumplidos.  |  -  |
|**429** | Límite de peticiones superado para esta IP, cuenta o correo. |  * Retry-After - Segundos que faltan para poder reintentar. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **renovarSesion**
> TokenAcceso renovarSesion()

Rota el token de renovación: el presentado queda consumido y se emite uno nuevo en la cookie. Exige `Origin` permitido y `X-CSRF-Token` coincidente con la cookie `csrf_token`.  Si el token presentado ya se había consumido, se revoca la familia completa y se responde 401 con el mismo esquema de problema que cualquier otro fallo: no se distingue reutilización de caducidad. 

### Example

```typescript
import {
    AutenticacinApi,
    Configuration
} from './api';

const configuration = new Configuration();
const apiInstance = new AutenticacinApi(configuration);

let xCSRFToken: string; //Valor de la cookie `csrf_token`; si falta o no coincide, 403. (default to undefined)

const { status, data } = await apiInstance.renovarSesion(
    xCSRFToken
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **xCSRFToken** | [**string**] | Valor de la cookie &#x60;csrf_token&#x60;; si falta o no coincide, 403. | defaults to undefined|


### Return type

**TokenAcceso**

### Authorization

[cookieRenovacion](../README.md#cookieRenovacion)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json, application/problem+json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Token de acceso renovado y cookie rotada. |  * Set-Cookie - Ambas cookies se envían expiradas (&#x60;Max-Age&#x3D;0&#x60;). <br>  |
|**401** | Token ausente, caducado o reutilizado. En los tres casos la cookie &#x60;renovacion&#x60; se envía expirada y el cuerpo es el problema genérico: no se distingue el motivo. |  * Set-Cookie - Ambas cookies se envían expiradas (&#x60;Max-Age&#x3D;0&#x60;). <br>  |
|**403** | Rol insuficiente, &#x60;Origin&#x60; no permitido, CSRF ausente o discordante, o cambio obligatorio pendiente.  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

