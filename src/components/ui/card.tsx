import * as React from 'react';
import { Card as MUICard } from '@mui/material';

const Card = React.forwardRef<
  HTMLDivElement,
  any
>((props, ref) => {
  return <MUICard ref={ref} {...props} />;
});

Card.displayName = 'Card';
export default Card;