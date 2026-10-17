import type { Component } from 'solid-js'
import { onCleanup, onMount, Show } from 'solid-js'
import { TextField, TextFieldInput } from './ui/TextField'
import { SEARCH_INPUT_ID, setSearchActive } from '../lib/searchFocus'

interface SearchFieldProps {
  placeholder: string
  value: string
  onInput: (value: string) => void
  onClear: () => void
}

const SearchField: Component<SearchFieldProps> = (props) => {
  onMount(() => setSearchActive(true))
  onCleanup(() => setSearchActive(false))

  return (
    <TextField class="flex-1">
      <div class="relative">
        <div class="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
          <i class="codicon codicon-search text-muted-foreground text-xl" />
        </div>
        <TextFieldInput
          id={SEARCH_INPUT_ID}
          type="text"
          placeholder={props.placeholder}
          value={props.value}
          onInput={(e) => props.onInput(e.currentTarget.value)}
          class="pr-10 pl-10"
        />
        <Show when={props.value}>
          <div class="absolute inset-y-0 right-0 flex items-center pr-3">
            <button
              onClick={() => props.onClear()}
              class="text-muted-foreground hover:text-foreground focus:outline-none"
              title="Clear search"
            >
              <i class="codicon codicon-close text-xl" />
            </button>
          </div>
        </Show>
      </div>
    </TextField>
  )
}

export default SearchField
