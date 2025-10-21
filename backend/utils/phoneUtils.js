const { parsePhoneNumberFromString } = require("libphonenumber-js");

function isValidInternationalPhone(phone, defaultCountry = "EG") {
  if (!phone || typeof phone !== "string") return false;
  const parsed = parsePhoneNumberFromString(phone.trim(), defaultCountry);
  return parsed?.isValid() ? parsed.number : false;
}

function joiPhoneValidator(value, helpers) {
  const isValid = isValidInternationalPhone(value);
  if (!isValid) {
    return helpers.error("any.invalid");
  }
  return value;
}

module.exports = { isValidInternationalPhone, joiPhoneValidator };
