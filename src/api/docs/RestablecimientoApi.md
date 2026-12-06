# RestablecimientoApi

All URIs are relative to *http://localhost:3000*

|Method | HTTP request | Description|
|------------- | ------------- | -------------|
|[**restablecerContrasena**](#restablecercontrasena) | **POST** /api/v1/autenticacion/restablecer-contrasena | Define una contraseña nueva con el token del correo|
|[**solicitarRestablecimiento**](#solicitarrestablecimiento) | **POST** /api/v1/autenticacion/solicitar-restablecimiento | Solicita un enlace de restablecimiento|

# **restablecerContrasena**
> restablecerContrasena(restablecimiento)

Consume el token y fija la contraseña. Revoca todas las sesiones del usuario e invalida los demás tokens de restablecimiento pendientes.  Un token expirado, ya usado o inexistente produce el mismo 400 genérico: el motivo no se distingue. 

### Example

```typescript
import {
    RestablecimientoApi,
    Configuration,
    Restablecimiento
} from './api';

const configuration = new Configuration();
const apiInstance = new RestablecimientoApi(configuration);

let restablecimiento: Restablecimiento; //

const { status, data } = await apiInstance.restablecerContrasena(
    restablecimiento
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **restablecimiento** | **Restablecimiento**|  | |


### Return type

void (empty response body)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/problem+json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**204** | Contraseña restablecida; todas las sesiones quedan revocadas. |  -  |
|**400** | Token de restablecimiento expirado, ya usado o inexistente. |  -  |
|**422** | Entrada mal formada, contraseña que no cumple la política o contraseña actual incorrecta. Incluye la lista de criterios incumplidos.  |  -  |
|**429** | Límite de peticiones superado para esta IP, cuenta o correo. |  * Retry-After - Segundos que faltan para poder reintentar. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **solicitarRestablecimiento**
> solicitarRestablecimiento(solicitudRestablecimiento)

Responde **202 siempre**, exista o no la cuenta y exista o no el envío de correo. Si la cuenta existe y está activa, se envía un enlace con un token de un solo uso válido 45 minutos; pedir uno nuevo invalida los pendientes.  La respuesta tarda un mínimo constante para no delatar por tiempo si la cuenta existe. 

### Example

```typescript
import {
    RestablecimientoApi,
    Configuration,
    SolicitudRestablecimiento
} from './api';

const configuration = new Configuration();
const apiInstance = new RestablecimientoApi(configuration);

let solicitudRestablecimiento: SolicitudRestablecimiento; //

const { status, data } = await apiInstance.solicitarRestablecimiento(
    solicitudRestablecimiento
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **solicitudRestablecimiento** | **SolicitudRestablecimiento**|  | |


### Return type

void (empty response body)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/problem+json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**202** | Solicitud aceptada; el resultado real no se revela. |  -  |
|**422** | Entrada mal formada, contraseña que no cumple la política o contraseña actual incorrecta. Incluye la lista de criterios incumplidos.  |  -  |
|**429** | Límite de peticiones superado para esta IP, cuenta o correo. |  * Retry-After - Segundos que faltan para poder reintentar. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

