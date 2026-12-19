import { LDAP, targetLabel, valuesToSave } from "./connections";

test("names an app from its ARN", () => {
  expect(targetLabel("arn:minio:sqs::my-app:webhook")).toBe("my-app (Webhook)");
  expect(targetLabel("arn:minio:sqs::_:kafka")).toBe("Default (Kafka)");
  expect(targetLabel("other")).toBe("other");
});

test("an empty password is not sent, so the saved one stays", () => {
  const values = valuesToSave(LDAP.fields, { server_addr: " ldap:389 " });
  expect(values.enable).toBe("on");
  expect(values.server_addr).toBe("ldap:389");
  expect(values.server_insecure).toBe("off");
  expect(values.group_search_filter).toBe("");
  expect("lookup_bind_password" in values).toBe(false);
});
