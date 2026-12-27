import '@matekit/react/styles-no-fonts.css';
import { useState } from 'react';
import {
  Button, Card, CardHeadline, CardPrimaryAction, Checkbox, ChipGroup, Dialog, DialogHeadline, FilterChip, Menu, MenuContent, MenuItem, MenuTrigger,
  Select, SelectContent, SelectLabel, SelectOption, Slider, Switch, Tab, TabList, TabPanel, Tabs, TextField, TextFieldInput, TextFieldLabel,
} from '@matekit/react';
import { named, start } from './start.js';

function App() {
  const [open, setOpen] = useState(false);
  return <div className="page">
    <div>{['Home', 'Movies', 'Settings'].map((x) => <Button key={x} {...named(x)}>{x}</Button>)}</div>
    <div>
      <Tabs defaultValue="a" style={{ width: 900 }}><TabList aria-label="Sections">{['a', 'b', 'c'].map((x) => <Tab key={x} value={x} {...named(`tab-${x}`)}>{x}</Tab>)}</TabList>
        {['a', 'b', 'c'].map((x) => <TabPanel key={x} value={x} tabIndex={-1}>{x}</TabPanel>)}</Tabs>
      <ChipGroup aria-label="Filters">{['1', '2', '3'].map((x) => <FilterChip key={x} value={x} {...named(`chip-${x}`)}>{x}</FilterChip>)}</ChipGroup>
      <div className="row">{['Crab', 'Owl', 'Fox', 'Llama'].map((x) => <Card key={x} className="card"><CardPrimaryAction {...named(x)}><CardHeadline>{x}</CardHeadline></CardPrimaryAction>{x === 'Fox' && <Button {...named('play')}>Play</Button>}</Card>)}</div>
      <div className="row">
        <TextField style={{ width: 200 }}><TextFieldLabel>Name</TextFieldLabel><TextFieldInput {...named('text')} /></TextField>
        <div style={{ width: 200 }}><Slider label="Volume" defaultValue={50} {...named('slider')} /></div>
        <Switch {...named('switch')}>Wifi</Switch><Checkbox {...named('checkbox')}>Agree</Checkbox>
      </div>
      <div className="row">
        <Select defaultValue="low" style={{ width: 200 }} {...named('select')}><SelectLabel>Quality</SelectLabel><SelectContent>{['low', 'high'].map((x) => <SelectOption key={x} value={x}>{x}</SelectOption>)}</SelectContent></Select>
        <Menu><MenuTrigger><Button {...named('menu')}>Menu</Button></MenuTrigger><MenuContent>{['copy', 'paste'].map((x) => <MenuItem key={x} {...named(x)}>{x}</MenuItem>)}</MenuContent></Menu>
        <Button {...named('dialog')} onClick={() => setOpen(true)}>Dialog</Button>
      </div>
      <Button {...named('end')}>End</Button>
    </div>
    <Dialog open={open} onClose={() => setOpen(false)}><DialogHeadline>Sure?</DialogHeadline><div className="row">{['no', 'yes'].map((x) => <Button key={x} {...named(x)} onClick={() => setOpen(false)}>{x}</Button>)}</div></Dialog>
  </div>;
}
start(<App />);
