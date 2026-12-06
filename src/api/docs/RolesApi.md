# RolesApi

All URIs are relative to *http://localhost:3000*

|Method | HTTP request | Description|
|------------- | ------------- | -------------|
|[**consultarRol**](#consultarrol) | **GET** /api/v1/roles/{id} | Consulta un rol|
|[**crearRol**](#crearrol) | **POST** /api/v1/roles | Crea un rol|
|[**editarRol**](#editarrol) | **PUT** /api/v1/roles/{id} | Reemplaza nombre y descripción de un rol|
|[**eliminarRol**](#eliminarrol) | **DELETE** /api/v1/roles/{id} | Elimina un rol sin usuarios asignados|
|[**listarRoles**](#listarroles) | **GET** /api/v1/roles | Lista el catálogo de roles|

# **consultarRol**
> Rol consultarRol()


### Example

```typescript
import {
    RolesApi,
    Configuration
} from './api';

const configuration = new Configuration();
const apiInstance = new RolesApi(configuration);

let id: number; //Identificador del rol. (default to undefined)

const { status, data } = await apiInstance.consultarRol(
    id
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] | Identificador del rol. | defaults to undefined|


### Return type

**Rol**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json, application/problem+json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Rol solicitado. |  -  |
|**401** | Token de acceso ausente, inválido o expirado; o token de renovación inválido, caducado o reutilizado. No se distingue el motivo.  |  -  |
|**403** | Rol insuficiente, &#x60;Origin&#x60; no permitido, CSRF ausente o discordante, o cambio obligatorio pendiente.  |  -  |
|**404** | El recurso solicitado no existe. |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **crearRol**
> Rol crearRol(altaRol)

El nombre se normaliza a mayúsculas y es único sin distinguir mayúsculas: `gestor` y `GESTOR` producen el mismo rol y el segundo intento devuelve 409. 

### Example

```typescript
import {
    RolesApi,
    Configuration,
    AltaRol
} from './api';

const configuration = new Configuration();
const apiInstance = new RolesApi(configuration);

let altaRol: AltaRol; //

const { status, data } = await apiInstance.crearRol(
    altaRol
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **altaRol** | **AltaRol**|  | |


### Return type

**Rol**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json, application/problem+json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**201** | Rol creado. |  -  |
|**401** | Token de acceso ausente, inválido o expirado; o token de renovación inválido, caducado o reutilizado. No se distingue el motivo.  |  -  |
|**403** | Rol insuficiente, &#x60;Origin&#x60; no permitido, CSRF ausente o discordante, o cambio obligatorio pendiente.  |  -  |
|**409** | La operación choca con una regla: correo o rol duplicado, rol en uso, último administrador, o intento de modificar la propia cuenta.  |  -  |
|**422** | Entrada mal formada, contraseña que no cumple la política o contraseña actual incorrecta. Incluye la lista de criterios incumplidos.  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **editarRol**
> Rol editarRol(edicionRol)

El nombre se normaliza a mayúsculas. El rol `ADMIN` no puede cambiar de nombre: el intento devuelve 409. El resto de roles sí puede renombrarse, con la misma unicidad que al crearlos. 

### Example

```typescript
import {
    RolesApi,
    Configuration,
    EdicionRol
} from './api';

const configuration = new Configuration();
const apiInstance = new RolesApi(configuration);

let id: number; //Identificador del rol. (default to undefined)
let edicionRol: EdicionRol; //

const { status, data } = await apiInstance.editarRol(
    id,
    edicionRol
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **edicionRol** | **EdicionRol**|  | |
| **id** | [**number**] | Identificador del rol. | defaults to undefined|


### Return type

**Rol**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json, application/problem+json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Rol actualizado. |  -  |
|**401** | Token de acceso ausente, inválido o expirado; o token de renovación inválido, caducado o reutilizado. No se distingue el motivo.  |  -  |
|**403** | Rol insuficiente, &#x60;Origin&#x60; no permitido, CSRF ausente o discordante, o cambio obligatorio pendiente.  |  -  |
|**404** | El recurso solicitado no existe. |  -  |
|**409** | La operación choca con una regla: correo o rol duplicado, rol en uso, último administrador, o intento de modificar la propia cuenta.  |  -  |
|**422** | Entrada mal formada, contraseña que no cumple la política o contraseña actual incorrecta. Incluye la lista de criterios incumplidos.  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **eliminarRol**
> eliminarRol()

Si algún usuario tiene el rol, responde 409 y no cambia nada. La base lo garantiza con una clave foránea `RESTRICT`. 

### Example

```typescript
import {
    RolesApi,
    Configuration
} from './api';

const configuration = new Configuration();
const apiInstance = new RolesApi(configuration);

let id: number; //Identificador del rol. (default to undefined)

const { status, data } = await apiInstance.eliminarRol(
    id
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] | Identificador del rol. | defaults to undefined|


### Return type

void (empty response body)

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/problem+json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**204** | Rol eliminado. |  -  |
|**401** | Token de acceso ausente, inválido o expirado; o token de renovación inválido, caducado o reutilizado. No se distingue el motivo.  |  -  |
|**403** | Rol insuficiente, &#x60;Origin&#x60; no permitido, CSRF ausente o discordante, o cambio obligatorio pendiente.  |  -  |
|**404** | El recurso solicitado no existe. |  -  |
|**409** | La operación choca con una regla: correo o rol duplicado, rol en uso, último administrador, o intento de modificar la propia cuenta.  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **listarRoles**
> ListaRoles listarRoles()

Orden por nombre ascendente. El catálogo es corto y no se pagina.

### Example

```typescript
import {
    RolesApi,
    Configuration
} from './api';

const configuration = new Configuration();
const apiInstance = new RolesApi(configuration);

const { status, data } = await apiInstance.listarRoles();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**ListaRoles**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json, application/problem+json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Todos los roles. |  -  |
|**401** | Token de acceso ausente, inválido o expirado; o token de renovación inválido, caducado o reutilizado. No se distingue el motivo.  |  -  |
|**403** | Rol insuficiente, &#x60;Origin&#x60; no permitido, CSRF ausente o discordante, o cambio obligatorio pendiente.  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

