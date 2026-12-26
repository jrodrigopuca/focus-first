[← Decisions](README.md)

# ADR-0011: A card contains elements, and is never a field

- **Status:** accepted (2026-12-26)
- **Drivers:** A card can hold several different elements: buttons, links, a search field. If a card could also be a field, the same card would sometimes navigate with the arrows and sometimes keep them, without anyone asking for it.
- **Decision:** Focus goes to **elements** (a button, a link, a field). A **card** groups one or more of them. In the engine, an element is an `item` and a card can be a `zone`. How arrows behave inside a field belongs to that field, never to the card around it. The engine gets no primitive for each kind of field.
- **Accepted cost:** A card with editable text needs a field inside, instead of becoming editable itself.
- **Revisit if:** A real component cannot be built as a container with elements inside.

## In practice

| Card | How to build it |
|---|---|
| With a single action | The whole card is the element: a `<button>` or a link |
| With several elements | A container that does not receive focus, such as `<article>`, with the elements inside. Declare it as a zone to know when focus enters or leaves it |

- **Do not put a field or a button inside a card that is itself a button.** axe-core reports it as `nested-interactive`.
- **Declaring each card as a zone is meant for dozens of cards, not hundreds.** With 500 zones a move takes 7.5 ms with the CPU slowed 6×.

## What was checked

In Chrome, with the v0.1 keyboard adapter:

- Cards made with a button, a link or a `<div>`, inside a form or an editable area, or with a field inside, all navigate normally while focus is not in the field.
- Arrows go through the elements of a card and on to the next card, with and without zones.
- The adapter looks at the focused element on every key press, so removing a field leaves nothing behind in its card.
