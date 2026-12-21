import React from 'react';
import { Button } from '@mui/material';

// Legacy variant names mapped onto the themed MUI button variants.
const VARIANTS = {
  primary: { variant: 'contained', color: 'primary' },
  secondary: { variant: 'outlined', color: 'primary' },
  outline: { variant: 'outlined', color: 'primary' },
  ghost: { variant: 'text', color: 'primary' },
  danger: { variant: 'outlined', color: 'error' },
};

const ActionButton = ({ variant = 'primary', size = 'medium', children, sx, ...props }) => {
  const mapped = VARIANTS[variant] || VARIANTS.primary;
  return <Button variant={mapped.variant} color={mapped.color} size={size} sx={sx} {...props}>{children}</Button>;
};

export default ActionButton;
