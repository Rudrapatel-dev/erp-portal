declare module "@radix-ui/react-slot" {
  import * as React from "react";

  export type SlotProps<
    Elem extends Element = HTMLElement,
    Props = React.HTMLAttributes<Elem>
  > = Props & {
    children?: React.ReactNode;
  };

  export const Slot: React.ForwardRefExoticComponent<
    React.HTMLAttributes<HTMLElement> & {
      children?: React.ReactNode;
    } & React.RefAttributes<HTMLElement>
  >;

  export const Root: typeof Slot;
}
