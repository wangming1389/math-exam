const temporarySchemaPattern = /^math_e2e_[a-f0-9]{32}$/;

export function requireTemporarySchema(value: string | undefined): string {
  if (!value || !temporarySchemaPattern.test(value))
    throw new Error(
      "E2E requires its generated temporary schema; refusing to use application tables.",
    );
  return value;
}
