# Usuario

Nunca incluye la contraseña, su hash, los intentos fallidos ni el bloqueo. Esos datos no se exponen ni siquiera al `ADMIN`. 

## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**id** | **number** |  | [default to undefined]
**correo** | **string** |  | [default to undefined]
**primer_nombre** | **string** |  | [default to undefined]
**segundo_nombre** | **string** |  | [optional] [default to undefined]
**primer_apellido** | **string** |  | [default to undefined]
**segundo_apellido** | **string** |  | [optional] [default to undefined]
**esta_activo** | **boolean** |  | [default to undefined]
**debe_cambiar_contrasena** | **boolean** | Si es &#x60;true&#x60;, el usuario solo puede operar sobre su perfil y su contraseña. | [default to undefined]
**roles** | [**Array&lt;RolRef&gt;**](RolRef.md) |  | [default to undefined]
**creado_en** | **string** |  | [default to undefined]
**actualizado_en** | **string** |  | [default to undefined]

## Example

```typescript
import { Usuario } from './api';

const instance: Usuario = {
    id,
    correo,
    primer_nombre,
    segundo_nombre,
    primer_apellido,
    segundo_apellido,
    esta_activo,
    debe_cambiar_contrasena,
    roles,
    creado_en,
    actualizado_en,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
