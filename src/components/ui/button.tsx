import * as React from 'react';
import { Button as MUIButton } from '@mui/material';

const Button = React.forwardRef<
  HTMLButtonElement,
  any
>((props, ref) => {
  return <MUIButton ref={ref} {...props} />;
});

Button.displayName = 'Button';
export default Button;