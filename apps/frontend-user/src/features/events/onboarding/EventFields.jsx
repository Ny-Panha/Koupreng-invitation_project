import FormField from "@/shared/ui/FormField";
import { eventFields } from "./eventFields";
import { getEventExamples } from "@/shared/utils/eventPlaceholders";

export default function EventFields({ form, setForm, type, en, errors = {}, onBlur, draft = false, grouped = false, disabled = false, scope }) {
  const schedule = ['eventDate','eventTime','venueName','venueAddress','googleMapUrl'];
  const fields = eventFields(type).filter(([key]) => !scope || (scope === 'schedule' ? schedule.includes(key) : !schedule.includes(key)));
  const examples = getEventExamples(type, en ? "en" : "km");

  const field = ([key, kh, english, inputType = "text", required = true]) => {
    const errorId = `event-${key}-error`;
    const isRequired = required && (!draft || key === "title");
    const examplePlaceholder = examples[key] || (inputType === "url" ? "https://maps.app.goo.gl/…" : undefined);

    return (
      <FormField key={key} required={isRequired} error={errors[key]} descriptionId={errorId}
        helperText={inputType === "time" ? (en ? "Cambodia time (ICT)" : "ម៉ោងនៅកម្ពុជា (ICT)") : undefined}
        label={en ? english : kh} htmlFor={`event-${key}`}>
        <input id={`event-${key}`} name={key} type={inputType} lang={en ? "en" : "km"} maxLength={key === "venueAddress" ? 1000 : 255}
          placeholder={examplePlaceholder}
          disabled={disabled}
          value={form[key] || ""} onBlur={() => onBlur?.(key)} onChange={e => setForm(current => ({ ...current, [key]: e.target.value }))} />
      </FormField>
    );
  };
  if (!grouped) return <div className={`event-wizard-grid event-fields-${String(type || "OTHER").toLowerCase()}`}>{fields.map(field)}</div>;
  const sections = [
    [en ? 'Event information' : 'ព័ត៌មានកម្មវិធី', fields.filter(([key]) => !['eventDate','eventTime','venueName','venueAddress','googleMapUrl'].includes(key))],
    [en ? 'Date and venue' : 'កាលបរិច្ឆេទ និងទីកន្លែង', fields.filter(([key]) => ['eventDate','eventTime','venueName','venueAddress'].includes(key))],
    [en ? 'Maps and location' : 'ផែនទី និងទីតាំង', fields.filter(([key]) => key === 'googleMapUrl')],
  ];
  return <div className="event-settings-fields">{sections.map(([title, items]) => <fieldset className="event-settings-section" key={title}><legend>{title}</legend><div className="event-wizard-grid">{items.map(field)}</div></fieldset>)}</div>;
}
