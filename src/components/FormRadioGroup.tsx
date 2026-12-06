import { Radio } from "antd";
import type { RadioGroupProps } from "antd";

type FormRadioGroupProps = RadioGroupProps & React.AriaAttributes;

// A Radio.Group for use as a Form.Item child. Form.Item adds aria-required /
// aria-invalid to its child, but Radio.Group renders a plain <div> with no
// role, where those attributes aren't allowed. They go on a radiogroup
// wrapper instead, so screen readers still hear "required".
const FormRadioGroup = ({
  "aria-required": ariaRequired,
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedBy,
  ...props
}: FormRadioGroupProps) => (
  <div
    role="radiogroup"
    aria-required={ariaRequired}
    aria-invalid={ariaInvalid}
    aria-describedby={ariaDescribedBy}
  >
    <Radio.Group {...props} />
  </div>
);

export default FormRadioGroup;
