import { Dialog, DropdownMenu, Select, Slider, Switch, Tabs, ToggleGroup } from 'radix-ui';
import { named, start } from './start.js';

function App() {
  return <div className="page">
    <div>{['Home', 'Movies', 'Settings'].map((x) => <button key={x} {...named(x)}>{x}</button>)}</div>
    <div>
      <Tabs.Root defaultValue="a"><Tabs.List className="row">{['a', 'b', 'c'].map((x) => <Tabs.Trigger key={x} value={x} {...named(`tab-${x}`)}>{x}</Tabs.Trigger>)}</Tabs.List></Tabs.Root>
      <ToggleGroup.Root type="multiple" className="row">{['1', '2', '3'].map((x) => <ToggleGroup.Item key={x} value={x} {...named(`chip-${x}`)}>{x}</ToggleGroup.Item>)}</ToggleGroup.Root>
      <div className="row">{['Crab', 'Owl', 'Fox', 'Llama'].map((x) => <button key={x} className="card" {...named(x)}>{x}</button>)}</div>
      <div className="row">
        <input style={{ width: 150 }} aria-label="Name" {...named('text')} />
        <Slider.Root defaultValue={[50]} style={{ position: 'relative', width: 200, height: 20, background: '#ccc' }}><Slider.Track><Slider.Range /></Slider.Track><Slider.Thumb aria-label="Volume" style={{ display: 'block', width: 20, height: 20, background: '#444' }} {...named('slider')} /></Slider.Root>
        <Switch.Root {...named('switch')}>Wifi</Switch.Root>
      </div>
      <div className="row">
        <Select.Root defaultValue="low"><Select.Trigger aria-label="Quality" {...named('select')}><Select.Value /></Select.Trigger><Select.Portal><Select.Content><Select.Viewport>{['low', 'high'].map((x) => <Select.Item key={x} value={x}><Select.ItemText>{x}</Select.ItemText></Select.Item>)}</Select.Viewport></Select.Content></Select.Portal></Select.Root>
        <DropdownMenu.Root><DropdownMenu.Trigger {...named('menu')}>Menu</DropdownMenu.Trigger><DropdownMenu.Portal><DropdownMenu.Content>{['copy', 'paste'].map((x) => <DropdownMenu.Item key={x} {...named(x)}>{x}</DropdownMenu.Item>)}</DropdownMenu.Content></DropdownMenu.Portal></DropdownMenu.Root>
        <Dialog.Root><Dialog.Trigger {...named('dialog')}>Dialog</Dialog.Trigger><Dialog.Portal><Dialog.Content aria-describedby={undefined} style={{ position: 'fixed', top: 150, left: 250, padding: 40, background: '#fff' }}><Dialog.Title>Sure?</Dialog.Title><div className="row">{['no', 'yes'].map((x) => <Dialog.Close key={x} {...named(x)}>{x}</Dialog.Close>)}</div></Dialog.Content></Dialog.Portal></Dialog.Root>
      </div>
      <button {...named('end')}>End</button>
    </div>
  </div>;
}
start(<App />);
