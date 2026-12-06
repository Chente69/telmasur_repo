# ProblemaValidacion


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**type** | **string** |  | [default to undefined]
**title** | **string** |  | [default to undefined]
**status** | **number** |  | [default to undefined]
**detail** | **string** |  | [default to undefined]
**instance** | **string** |  | [default to undefined]
**errores** | [**Array&lt;ErrorCampo&gt;**](ErrorCampo.md) | Un elemento por criterio incumplido. | [default to undefined]

## Example

```typescript
import { ProblemaValidacion } from './api';

const instance: ProblemaValidacion = {
    type,
    title,
    status,
    detail,
    instance,
    errores,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
