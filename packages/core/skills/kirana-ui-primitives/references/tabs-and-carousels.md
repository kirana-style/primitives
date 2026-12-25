# Tabs, segmented control, carousel and steps

## The mark that moves to what is chosen

A mark that moves to what is chosen is placed by the design from the variables it is given:
a tabs' indicator from `--active-tab-left`, `-width` … (measured in its list), a segmented
control's from `--checked-item-left`, `-top`, `-width`, `-height` (in its root).

Give the box it is in `position: relative` and the mark `position: absolute`; give each tab
or item `position: relative` too, or the mark is painted over its text; and leave its
transition off while `data-activation-direction="none"`, so it does not slide in where it
first lands.

A segmented control or Tabs: `form-controls.md`, beside this file, says which.

## When something is wrong

- **A counter reads "1 of 0" on a server**: a carousel counts its slides in the page. On a
  page a server draws, give the root `count` and each slide its `index` (as Steps takes
  `count` and each step its `index`).
