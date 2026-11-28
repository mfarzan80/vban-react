import Ajv, { type ErrorObject } from 'ajv';

export interface DocumentIssue {
  file: string;
  path: string;
  message: string;
}

const ajv = new Ajv({ allErrors: true, strict: false });

function describe(e: ErrorObject): string {
  switch (e.keyword) {
    case 'required':
      return `فیلد «${(e.params as { missingProperty: string }).missingProperty}» الزامی است`;
    case 'additionalProperties':
      return `فیلد ناشناخته «${(e.params as { additionalProperty: string }).additionalProperty}»`;
    case 'enum':
      return `مقدار مجاز نیست؛ یکی از: ${(e.params as { allowedValues: unknown[] }).allowedValues.map((v) => JSON.stringify(v)).join('، ')}`;
    case 'type':
      return `نوع باید ${(e.params as { type: string }).type} باشد`;
    default:
      return e.message ?? e.keyword;
  }
}

export function validateJsonDocument(file: string, schema: object, doc: unknown): DocumentIssue[] {
  const validate = ajv.compile(schema);
  if (validate(doc)) return [];
  return (validate.errors ?? []).map((e) => ({
    file,
    path: e.instancePath.replace(/^\//, '').replace(/\//g, '.') || '(ریشه)',
    message: describe(e),
  }));
}
