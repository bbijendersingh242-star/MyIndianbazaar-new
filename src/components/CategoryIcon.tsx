import React from 'react';
import {
  Armchair,
  Bike,
  BookOpen,
  Briefcase,
  Building2,
  Car,
  Laptop,
  Package,
  PawPrint,
  Refrigerator,
  Shirt,
  Smartphone,
  Sprout,
  Trophy,
} from 'lucide-react';

const ICON_MAP: Record<string, React.ComponentType<{className?: string}>> = {
  Smartphone,
  Laptop,
  Car,
  Bike,
  Building2,
  Armchair,
  Shirt,
  Refrigerator,
  Briefcase,
  BookOpen,
  Trophy,
  Sprout,
  PawPrint,
  Package,
};

export const CategoryIcon: React.FC<{name: string; className?: string}> = ({
  name,
  className = 'h-5 w-5',
}) => {
  const Icon = ICON_MAP[name] || Package;
  return <Icon className={className} />;
};
