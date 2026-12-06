# UsuariosApi

All URIs are relative to *http://localhost:3000*

|Method | HTTP request | Description|
|------------- | ------------- | -------------|
|[**agregarRol**](#agregarrol) | **POST** /api/v1/usuarios/{id}/roles/{rol_id} | Añade un rol a un usuario|
|[**consultarUsuario**](#consultarusuario) | **GET** /api/v1/usuarios/{id} | Consulta un usuario por identificador|
|[**crearUsuario**](#crearusuario) | **POST** /api/v1/usuarios | Crea un usuario|
|[**editarUsuario**](#editarusuario) | **PUT** /api/v1/usuarios/{id} | Reemplaza los datos editables de un usuario|
|[**eliminarUsuario**](#eliminarusuario) | **DELETE** /api/v1/usuarios/{id} | Elimina físicamente un usuario|
|[**listarUsuarios**](#listarusuarios) | **GET** /api/v1/usuarios | Lista usuarios con paginación y filtros|
|[**quitarRol**](#quitarrol) | **DELETE** /api/v1/usuarios/{id}/roles/{rol_id} | Quita un rol a un usuario|
|[**reemplazarRoles**](#reemplazarroles) | **PUT** /api/v1/usuarios/{id}/roles | Reemplaza el conjunto de roles de un usuario|
|[**restablecerContrasenaAdministrador**](#restablecercontrasenaadministrador) | **POST** /api/v1/usuarios/{id}/restablecer-contrasena | Asigna una contraseña temporal a otro usuario|

# **agregarRol**
> agregarRol()

Idempotente: si ya lo tenía, responde 204 sin cambio.

### Example

```typescript
import {
    UsuariosApi,
    Configuration
} from './api';

const configuration = new Configuration();
const apiInstance = new UsuariosApi(configuration);

let id: number; //Identificador del usuario. (default to undefined)
let rolId: number; //Identificador del rol que se asigna o se quita. (default to undefined)

const { status, data } = await apiInstance.agregarRol(
    id,
    rolId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] | Identificador del usuario. | defaults to undefined|
| **rolId** | [**number**] | Identificador del rol que se asigna o se quita. | defaults to undefined|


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
|**204** | Rol asignado o ya presente. |  -  |
|**401** | Token de acceso ausente, inválido o expirado; o token de renovación inválido, caducado o reutilizado. No se distingue el motivo.  |  -  |
|**403** | Rol insuficiente, &#x60;Origin&#x60; no permitido, CSRF ausente o discordante, o cambio obligatorio pendiente.  |  -  |
|**404** | El recurso solicitado no existe. |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **consultarUsuario**
> Usuario consultarUsuario()


### Example

```typescript
import {
    UsuariosApi,
    Configuration
} from './api';

const configuration = new Configuration();
const apiInstance = new UsuariosApi(configuration);

let id: number; //Identificador del usuario. (default to undefined)

const { status, data } = await apiInstance.consultarUsuario(
    id
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] | Identificador del usuario. | defaults to undefined|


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
|**200** | Usuario con sus roles. |  -  |
|**401** | Token de acceso ausente, inválido o expirado; o token de renovación inválido, caducado o reutilizado. No se distingue el motivo.  |  -  |
|**403** | Rol insuficiente, &#x60;Origin&#x60; no permitido, CSRF ausente o discordante, o cambio obligatorio pendiente.  |  -  |
|**404** | El recurso solicitado no existe. |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **crearUsuario**
> Usuario crearUsuario(altaUsuario)

El usuario nace activo, con cambio obligatorio y sin sesiones. Las asignaciones de rol son atómicas: si un rol no existe, no se crea nada y se responde 404. 

### Example

```typescript
import {
    UsuariosApi,
    Configuration,
    AltaUsuario
} from './api';

const configuration = new Configuration();
const apiInstance = new UsuariosApi(configuration);

let altaUsuario: AltaUsuario; //

const { status, data } = await apiInstance.crearUsuario(
    altaUsuario
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **altaUsuario** | **AltaUsuario**|  | |


### Return type

**Usuario**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json, application/problem+json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**201** | Usuario creado. |  -  |
|**401** | Token de acceso ausente, inválido o expirado; o token de renovación inválido, caducado o reutilizado. No se distingue el motivo.  |  -  |
|**403** | Rol insuficiente, &#x60;Origin&#x60; no permitido, CSRF ausente o discordante, o cambio obligatorio pendiente.  |  -  |
|**404** | El recurso solicitado no existe. |  -  |
|**409** | La operación choca con una regla: correo o rol duplicado, rol en uso, último administrador, o intento de modificar la propia cuenta.  |  -  |
|**422** | Entrada mal formada, contraseña que no cumple la política o contraseña actual incorrecta. Incluye la lista de criterios incumplidos.  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **editarUsuario**
> Usuario editarUsuario(edicionUsuario)

Reemplazo completo: se envían los seis campos. `segundo_nombre` y `segundo_apellido` admiten `null`. Los roles no se tocan aquí.  Desactivar revoca las sesiones y los tokens de restablecimiento del usuario. No puede desactivarse ni quedarse sin administrador activo. 

### Example

```typescript
import {
    UsuariosApi,
    Configuration,
    EdicionUsuario
} from './api';

const configuration = new Configuration();
const apiInstance = new UsuariosApi(configuration);

let id: number; //Identificador del usuario. (default to undefined)
let edicionUsuario: EdicionUsuario; //

const { status, data } = await apiInstance.editarUsuario(
    id,
    edicionUsuario
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **edicionUsuario** | **EdicionUsuario**|  | |
| **id** | [**number**] | Identificador del usuario. | defaults to undefined|


### Return type

**Usuario**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json, application/problem+json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Usuario actualizado. |  -  |
|**401** | Token de acceso ausente, inválido o expirado; o token de renovación inválido, caducado o reutilizado. No se distingue el motivo.  |  -  |
|**403** | Rol insuficiente, &#x60;Origin&#x60; no permitido, CSRF ausente o discordante, o cambio obligatorio pendiente.  |  -  |
|**404** | El recurso solicitado no existe. |  -  |
|**409** | La operación choca con una regla: correo o rol duplicado, rol en uso, último administrador, o intento de modificar la propia cuenta.  |  -  |
|**422** | Entrada mal formada, contraseña que no cumple la política o contraseña actual incorrecta. Incluye la lista de criterios incumplidos.  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **eliminarUsuario**
> eliminarUsuario()

Borra en una sola transacción sus asignaciones de rol y todos sus tokens. No puede eliminar su propia cuenta ni al último administrador activo. 

### Example

```typescript
import {
    UsuariosApi,
    Configuration
} from './api';

const configuration = new Configuration();
const apiInstance = new UsuariosApi(configuration);

let id: number; //Identificador del usuario. (default to undefined)

const { status, data } = await apiInstance.eliminarUsuario(
    id
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] | Identificador del usuario. | defaults to undefined|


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
|**204** | Usuario eliminado. |  -  |
|**401** | Token de acceso ausente, inválido o expirado; o token de renovación inválido, caducado o reutilizado. No se distingue el motivo.  |  -  |
|**403** | Rol insuficiente, &#x60;Origin&#x60; no permitido, CSRF ausente o discordante, o cambio obligatorio pendiente.  |  -  |
|**404** | El recurso solicitado no existe. |  -  |
|**409** | La operación choca con una regla: correo o rol duplicado, rol en uso, último administrador, o intento de modificar la propia cuenta.  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **listarUsuarios**
> PaginaUsuarios listarUsuarios()

Orden estable por correo ascendente. `por_pagina` admite de 1 a 100 y por defecto es 20; `pagina` empieza en 1. Los filtros de texto buscan en los campos de nombre y en el correo. 

### Example

```typescript
import {
    UsuariosApi,
    Configuration
} from './api';

const configuration = new Configuration();
const apiInstance = new UsuariosApi(configuration);

let pagina: number; //Página solicitada, desde 1. (optional) (default to 1)
let porPagina: number; //Elementos por página, de 1 a 100. (optional) (default to 20)
let texto: string; //Busca en correo, primer nombre, segundo nombre y apellidos. (optional) (default to undefined)
let estado: 'activo' | 'inactivo'; //Filtra por estado de la cuenta. (optional) (default to undefined)
let rol: string; //Filtra por nombre de rol, sin distinguir mayúsculas. (optional) (default to undefined)

const { status, data } = await apiInstance.listarUsuarios(
    pagina,
    porPagina,
    texto,
    estado,
    rol
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **pagina** | [**number**] | Página solicitada, desde 1. | (optional) defaults to 1|
| **porPagina** | [**number**] | Elementos por página, de 1 a 100. | (optional) defaults to 20|
| **texto** | [**string**] | Busca en correo, primer nombre, segundo nombre y apellidos. | (optional) defaults to undefined|
| **estado** | [**&#39;activo&#39; | &#39;inactivo&#39;**]**Array<&#39;activo&#39; &#124; &#39;inactivo&#39;>** | Filtra por estado de la cuenta. | (optional) defaults to undefined|
| **rol** | [**string**] | Filtra por nombre de rol, sin distinguir mayúsculas. | (optional) defaults to undefined|


### Return type

**PaginaUsuarios**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json, application/problem+json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Página de usuarios. |  -  |
|**401** | Token de acceso ausente, inválido o expirado; o token de renovación inválido, caducado o reutilizado. No se distingue el motivo.  |  -  |
|**403** | Rol insuficiente, &#x60;Origin&#x60; no permitido, CSRF ausente o discordante, o cambio obligatorio pendiente.  |  -  |
|**422** | Entrada mal formada, contraseña que no cumple la política o contraseña actual incorrecta. Incluye la lista de criterios incumplidos.  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **quitarRol**
> quitarRol()

Idempotente si la asignación no existía. Responde 409 si quitarlo dejaría al último administrador activo sin rol `ADMIN`. 

### Example

```typescript
import {
    UsuariosApi,
    Configuration
} from './api';

const configuration = new Configuration();
const apiInstance = new UsuariosApi(configuration);

let id: number; //Identificador del usuario. (default to undefined)
let rolId: number; //Identificador del rol que se asigna o se quita. (default to undefined)

const { status, data } = await apiInstance.quitarRol(
    id,
    rolId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] | Identificador del usuario. | defaults to undefined|
| **rolId** | [**number**] | Identificador del rol que se asigna o se quita. | defaults to undefined|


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
|**204** | Rol quitado o ya ausente. |  -  |
|**401** | Token de acceso ausente, inválido o expirado; o token de renovación inválido, caducado o reutilizado. No se distingue el motivo.  |  -  |
|**403** | Rol insuficiente, &#x60;Origin&#x60; no permitido, CSRF ausente o discordante, o cambio obligatorio pendiente.  |  -  |
|**404** | El recurso solicitado no existe. |  -  |
|**409** | La operación choca con una regla: correo o rol duplicado, rol en uso, último administrador, o intento de modificar la propia cuenta.  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **reemplazarRoles**
> Usuario reemplazarRoles(asignacionRoles)

Sustituye la asignación completa. Una lista vacía deja al usuario sin roles. Si algún identificador no corresponde a un rol existente, responde 404 y no cambia ninguna asignación. Se respeta la protección del último administrador activo. 

### Example

```typescript
import {
    UsuariosApi,
    Configuration,
    AsignacionRoles
} from './api';

const configuration = new Configuration();
const apiInstance = new UsuariosApi(configuration);

let id: number; //Identificador del usuario. (default to undefined)
let asignacionRoles: AsignacionRoles; //

const { status, data } = await apiInstance.reemplazarRoles(
    id,
    asignacionRoles
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **asignacionRoles** | **AsignacionRoles**|  | |
| **id** | [**number**] | Identificador del usuario. | defaults to undefined|


### Return type

**Usuario**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json, application/problem+json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Roles reemplazados. |  -  |
|**401** | Token de acceso ausente, inválido o expirado; o token de renovación inválido, caducado o reutilizado. No se distingue el motivo.  |  -  |
|**403** | Rol insuficiente, &#x60;Origin&#x60; no permitido, CSRF ausente o discordante, o cambio obligatorio pendiente.  |  -  |
|**404** | El recurso solicitado no existe. |  -  |
|**409** | La operación choca con una regla: correo o rol duplicado, rol en uso, último administrador, o intento de modificar la propia cuenta.  |  -  |
|**422** | Entrada mal formada, contraseña que no cumple la política o contraseña actual incorrecta. Incluye la lista de criterios incumplidos.  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **restablecerContrasenaAdministrador**
> restablecerContrasenaAdministrador(contrasenaTemporal)

El usuario queda con cambio obligatorio y todas sus sesiones abiertas se revocan. La contraseña no se envía por correo ni se devuelve. 

### Example

```typescript
import {
    UsuariosApi,
    Configuration,
    ContrasenaTemporal
} from './api';

const configuration = new Configuration();
const apiInstance = new UsuariosApi(configuration);

let id: number; //Identificador del usuario. (default to undefined)
let contrasenaTemporal: ContrasenaTemporal; //

const { status, data } = await apiInstance.restablecerContrasenaAdministrador(
    id,
    contrasenaTemporal
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **contrasenaTemporal** | **ContrasenaTemporal**|  | |
| **id** | [**number**] | Identificador del usuario. | defaults to undefined|


### Return type

void (empty response body)

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/problem+json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**204** | Contraseña temporal asignada; sesiones revocadas. |  -  |
|**401** | Token de acceso ausente, inválido o expirado; o token de renovación inválido, caducado o reutilizado. No se distingue el motivo.  |  -  |
|**403** | Rol insuficiente, &#x60;Origin&#x60; no permitido, CSRF ausente o discordante, o cambio obligatorio pendiente.  |  -  |
|**404** | El recurso solicitado no existe. |  -  |
|**422** | Entrada mal formada, contraseña que no cumple la política o contraseña actual incorrecta. Incluye la lista de criterios incumplidos.  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

