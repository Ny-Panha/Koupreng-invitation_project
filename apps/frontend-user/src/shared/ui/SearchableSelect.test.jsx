import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import SearchableSelect from './SearchableSelect';
import { useLanguageStore } from '@/stores/useLanguageStore';
beforeEach(() => useLanguageStore.setState({ lang:'en' }));
afterEach(cleanup);
it('retains a typed custom name when moving to the next field', () => {
  function Form() {
    const [value,setValue] = useState('');
    return <><SearchableSelect label="Contributor" options={[]} value={value} onChange={setValue} onInputChange={setValue} onCreate={setValue} required /><input aria-label="Amount" /></>;
  }
  render(<Form />);
  const input = screen.getByRole('combobox');
  fireEvent.change(input,{target:{value:'Review Family'}});
  fireEvent.mouseDown(screen.getByLabelText('Amount'));
  expect(input).toHaveValue('Review Family');
  expect(input).toBeRequired();
});
it('selects with arrows and Enter, and closes Escape before the parent dialog', () => {
  const change=vi.fn(), escape=vi.fn();
  render(<div onKeyDown={escape}><SearchableSelect label="Guest" value="" options={[{value:'1',label:'Dara'},{value:'2',label:'Sokha'}]} onChange={change} /></div>);
  const input=screen.getByRole('combobox');
  fireEvent.keyDown(input,{key:'ArrowDown'});
  fireEvent.keyDown(input,{key:'ArrowDown'});
  fireEvent.keyDown(input,{key:'Enter'});
  expect(change).toHaveBeenCalledWith('2');
  fireEvent.keyDown(input,{key:'ArrowDown'}); escape.mockClear();
  fireEvent.keyDown(input,{key:'Escape'});
  expect(input).toHaveAttribute('aria-expanded','false');
  expect(escape).not.toHaveBeenCalled();
});
