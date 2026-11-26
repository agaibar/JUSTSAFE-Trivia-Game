import { Infinity as NoLimit, Timer } from 'lucide-react'
import StepSlider from '@/components/accessibility/StepSlider'
import {
  fromTimeValue,
  TIME_SLIDER_HINT,
  TIME_SLIDER_LABEL,
  timeSliderSteps,
  timeValue,
} from '@/components/quiz/quizText'
import { TIME_PER_QUESTION_OPTIONS, type TimePerQuestion } from '@/types/quiz'

const STEPS = timeSliderSteps(TIME_PER_QUESTION_OPTIONS)

type TimeSliderProps = { value: TimePerQuestion; onChange: (value: TimePerQuestion) => void }

// The time per question in every set-up: the accessibility panel's slider (a native range:
// arrows, Home and End; the value said in words), with its marks pressable.
function TimeSlider({ value, onChange }: TimeSliderProps) {
  return (
    <StepSlider
      label={TIME_SLIDER_LABEL}
      hint={TIME_SLIDER_HINT}
      hintPhoneHidden
      steps={STEPS}
      value={timeValue(value)}
      onChange={(step) => onChange(fromTimeValue(step))}
      start={<Timer className="size-6" />}
      end={<NoLimit className="size-6" />}
    />
  )
}

export default TimeSlider
