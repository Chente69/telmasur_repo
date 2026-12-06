import * as React from 'react';
import { Avatar as MUIAvatar } from '@mui/material';

const Avatar = React.forwardRef<
  HTMLDivElement,
  any
>((props, ref) => {
  return <MUIAvatar ref={ref} {...props} />;
});

Avatar.displayName = 'Avatar';
export default Avatar;