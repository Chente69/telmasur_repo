import * as React from 'react';
import { Badge as MUIBadge } from '@mui/material';

const Badge = React.forwardRef<
  HTMLSpanElement,
  any
>((props, ref) => {
  return <MUIBadge ref={ref} {...props} />;
});

Badge.displayName = 'Badge';
export default Badge;