"use client"
import {
  Field,
  FieldControl,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@ui-sdk/react/field"
import { Label } from "@ui-sdk/react/label"
import "./field.css"

/*
 * Field wires a label, description and error to the Sodium control inside it
 * (Input, Textarea, Select, Checkbox, Switch, Radio…). Agents find the control
 * by the FieldLabel's text.
 */

export { Field, FieldControl, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet, Label }
