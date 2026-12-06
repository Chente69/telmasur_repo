import * as React from 'react';
import { TextField as MUITextField } from '@mui/material';

const Input = React.forwardRef<
  HTMLInputElement,
  any
>((props, ref) => {
  return <MUITextField ref={ref} {...props} />;
});

Input.displayName = 'Input';
export default Input;