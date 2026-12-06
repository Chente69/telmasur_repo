# SaludApi

All URIs are relative to *http://localhost:3000*

|Method | HTTP request | Description|
|------------- | ------------- | -------------|
|[**estadoListo**](#estadolisto) | **GET** /health/ready | Comprueba que la base de datos responde|
|[**estadoVivo**](#estadovivo) | **GET** /health/live | Comprueba que el proceso está vivo|

# **estadoListo**
> EstadoListo estadoListo()

Responde 200 solo si la conexión con PostgreSQL funciona. Cualquier fallo se traduce en 503, sin detalles internos. 

### Example

```typescript
import {
    SaludApi,
    Configuration
} from './api';

const configuration = new Configuration();
const apiInstance = new SaludApi(configuration);

const { status, data } = await apiInstance.estadoListo();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**EstadoListo**

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json, application/problem+json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Servicio listo. |  -  |
|**503** | La base de datos no responde. |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **estadoVivo**
> EstadoVivo estadoVivo()

Responde mientras el proceso atienda peticiones. No consulta la base.

### Example

```typescript
import {
    SaludApi,
    Configuration
} from './api';

const configuration = new Configuration();
const apiInstance = new SaludApi(configuration);

const { status, data } = await apiInstance.estadoVivo();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**EstadoVivo**

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Proceso vivo. |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

