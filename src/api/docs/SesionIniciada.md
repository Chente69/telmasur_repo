# SesionIniciada


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**token_acceso** | **string** | JWT EdDSA que el cliente guarda en memoria. | [default to undefined]
**tipo_token** | **string** |  | [default to undefined]
**expira_en** | **string** | Expiración del token de acceso, 25 minutos tras su emisión. | [default to undefined]
**csrf_token** | **string** | Mismo valor que la cookie &#x60;csrf_token&#x60;, para el doble envío. | [default to undefined]
**usuario** | [**Usuario**](Usuario.md) |  | [default to undefined]

## Example

```typescript
import { SesionIniciada } from './api';

const instance: SesionIniciada = {
    token_acceso,
    tipo_token,
    expira_en,
    csrf_token,
    usuario,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
