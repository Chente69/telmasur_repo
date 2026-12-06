import * as React from 'react';
import { Typography as MUITypography } from '@mui/material';

const Typography = React.forwardRef<
  HTMLSpanElement,
  any
>((props, ref) => {
  return <MUITypography ref={ref} {...props} />;
});

Typography.displayName = 'Typography';
export default Typography;