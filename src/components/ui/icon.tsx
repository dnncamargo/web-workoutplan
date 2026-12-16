import {
  Activity,
  ArrowRight,
  CalendarDays,
  ChartNoAxesCombined,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CircleDashed,
  Columns2,
  Dumbbell,
  History,
  House,
  ImageOff,
  Info,
  Layers3,
  ListTodo,
  Plus,
  Search,
  Settings,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

const icons = {
  home: House,
  calendar: CalendarDays,
  layers: Layers3,
  dumbbell: Dumbbell,
  chart: ChartNoAxesCombined,
  history: History,
  search: Search,
  info: Info,
  settings: Settings,
  plus: Plus,
  arrowRight: ArrowRight,
  sparkles: Sparkles,
  activity: Activity,
  chevronRight: ChevronRight,
  chevronLeft: ChevronLeft,
  check: Check,
  circleCheck: CircleCheck,
  circleDashed: CircleDashed,
  columns: Columns2,
  list: ListTodo,
  imageOff: ImageOff,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof icons;

type IconProps = {
  name: IconName;
  size?: number;
  strokeWidth?: number;
  className?: string;
};

export function Icon({ name, size = 20, strokeWidth = 1.8, className }: IconProps) {
  const LucideIconComponent = icons[name];

  return (
    <LucideIconComponent
      aria-hidden="true"
      className={className}
      size={size}
      strokeWidth={strokeWidth}
      focusable="false"
    />
  );
}
