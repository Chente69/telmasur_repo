# AltaUsuario


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**correo** | **string** |  | [default to undefined]
**primer_nombre** | **string** |  | [default to undefined]
**segundo_nombre** | **string** |  | [optional] [default to undefined]
**primer_apellido** | **string** |  | [default to undefined]
**segundo_apellido** | **string** |  | [optional] [default to undefined]
**contrasena_temporal** | **string** |  | [default to undefined]
**roles** | **Set&lt;number&gt;** | Identificadores de roles existentes; puede ir vacío. | [default to undefined]

## Example

```typescript
import { AltaUsuario } from './api';

const instance: AltaUsuario = {
    correo,
    primer_nombre,
    segundo_nombre,
    primer_apellido,
    segundo_apellido,
    contrasena_temporal,
    roles,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
