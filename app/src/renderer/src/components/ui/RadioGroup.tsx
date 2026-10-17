import type { JSX, ValidComponent } from 'solid-js'
import { splitProps } from 'solid-js'

import * as RadioGroupPrimitive from '@kobalte/core/radio-group'
import type { PolymorphicProps } from '@kobalte/core/polymorphic'

import { cn } from '@renderer/lib/utils'

type RadioGroupRootProps<T extends ValidComponent = 'div'> =
  RadioGroupPrimitive.RadioGroupRootProps<T> & {
    class?: string | undefined
    children?: JSX.Element
  }

const RadioGroup = <T extends ValidComponent = 'div'>(
  props: PolymorphicProps<T, RadioGroupRootProps<T>>
) => {
  const [local, others] = splitProps(props as RadioGroupRootProps, ['class', 'children'])
  return (
    <RadioGroupPrimitive.Root class={cn('grid gap-2', local.class)} {...others}>
      {local.children}
    </RadioGroupPrimitive.Root>
  )
}

type RadioGroupItemProps<T extends ValidComponent = 'div'> =
  RadioGroupPrimitive.RadioGroupItemProps<T> & {
    class?: string | undefined
    children?: JSX.Element
  }

const RadioGroupItem = <T extends ValidComponent = 'div'>(
  props: PolymorphicProps<T, RadioGroupItemProps<T>>
) => {
  const [local, others] = splitProps(props as RadioGroupItemProps, ['class', 'children'])
  return (
    <RadioGroupPrimitive.Item class={cn('flex items-center gap-2', local.class)} {...others}>
      <RadioGroupPrimitive.ItemInput class="peer" />
      <RadioGroupPrimitive.ItemControl class="border-primary ring-offset-background peer-focus-visible:ring-ring data-[checked]:bg-primary data-[checked]:text-primary-foreground flex size-4 shrink-0 items-center justify-center rounded-full border peer-focus-visible:ring-2 peer-focus-visible:ring-offset-2 peer-focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 data-[checked]:border-none">
        <RadioGroupPrimitive.ItemIndicator class="flex items-center justify-center">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="currentColor"
            class="size-2.5"
          >
            <circle cx="12" cy="12" r="6" />
          </svg>
        </RadioGroupPrimitive.ItemIndicator>
      </RadioGroupPrimitive.ItemControl>
      {local.children}
    </RadioGroupPrimitive.Item>
  )
}

type RadioGroupItemLabelProps<T extends ValidComponent = 'span'> =
  RadioGroupPrimitive.RadioGroupItemLabelProps<T> & {
    class?: string | undefined
  }

const RadioGroupItemLabel = <T extends ValidComponent = 'span'>(
  props: PolymorphicProps<T, RadioGroupItemLabelProps<T>>
) => {
  const [local, others] = splitProps(props as RadioGroupItemLabelProps, ['class'])
  return (
    <RadioGroupPrimitive.ItemLabel
      class={cn('text-sm leading-none font-medium', local.class)}
      {...others}
    />
  )
}

export { RadioGroup, RadioGroupItem, RadioGroupItemLabel }
