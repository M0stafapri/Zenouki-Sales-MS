const Joi = require("joi");

const createEmployeeSchema = Joi.object({
  name: Joi.string().min(2).max(50).required(),
  personalPhone: Joi.string().optional(),
  username: Joi.string().min(4).max(20).required(),
  password: Joi.string().min(8).required(),
  position: Joi.string().required(),
  role: Joi.string().required(),
  baseSalary: Joi.number().min(0).required(),
  commissionRate: Joi.number().min(0).max(100).optional(),
  employmentDate: Joi.date().max("now").required(),
  terminationDate: Joi.date().optional().greater(Joi.ref("employmentDate")),
  linkedEmployee: Joi.string().optional(),
  executedTrips: Joi.array().items(Joi.string()).optional(),
  idDocument: Joi.string().optional(),
  cv: Joi.string().optional(),
});

const updateEmployeeSchema = createEmployeeSchema.fork(
  Object.keys(createEmployeeSchema.describe().keys),
  (schema) => schema.optional()
);

module.exports = {
  createEmployeeSchema,
  updateEmployeeSchema,
};
