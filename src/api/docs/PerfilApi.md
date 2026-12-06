# PerfilApi

All URIs are relative to *http://localhost:3000*

|Method | HTTP request | Description|
|------------- | ------------- | -------------|
|[**cambiarContrasena**](#cambiarcontrasena) | **POST** /api/v1/autenticacion/cambiar-contrasena | Cambia la contraseña propia|
|[**consultarPerfil**](#consultarperfil) | **GET** /api/v1/autenticacion/perfil | Consulta los datos del usuario autenticado|

# **cambiarContrasena**
> TokenAcceso cambiarContrasena(cambioContrasena)

Exige la contraseña actual y una nueva que cumpla la política. También sirve para salir del cambio obligatorio.  Al terminar: se revocan las demás familias de tokens del usuario, se invalidan los restablecimientos pendientes y se devuelve un token de acceso nuevo con la marca de cambio obligatorio ya apagada. La sesión que hace la petición sigue viva. 

### Example

```typescript
import {
    PerfilApi,
    Configuration,
    CambioContrasena
} from './api';

const configuration = new Configuration();
const apiInstance = new PerfilApi(configuration);

let cambioContrasena: CambioContrasena; //

const { status, data } = await apiInstance.cambiarContrasena(
    cambioContrasena
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **cambioContrasena** | **CambioContrasena**|  | |


### Return type

**TokenAcceso**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json, application/problem+json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Contraseña cambiada; token de acceso nuevo. |  -  |
|**401** | Token de acceso ausente, inválido o expirado; o token de renovación inválido, caducado o reutilizado. No se distingue el motivo.  |  -  |
|**422** | Entrada mal formada, contraseña que no cumple la política o contraseña actual incorrecta. Incluye la lista de criterios incumplidos.  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **consultarPerfil**
> Usuario consultarPerfil()

Devuelve el perfil propio con sus roles y la marca de cambio obligatorio. Está permitido incluso con cambio obligatorio pendiente. 

### Example

```typescript
import {
    PerfilApi,
    Configuration
} from './api';

const configuration = new Configuration();
const apiInstance = new PerfilApi(configuration);

const { status, data } = await apiInstance.consultarPerfil();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**Usuario**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json, application/problem+json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Perfil del usuario del token. |  -  |
|**401** | Token de acceso ausente, inválido o expirado; o token de renovación inválido, caducado o reutilizado. No se distingue el motivo.  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

