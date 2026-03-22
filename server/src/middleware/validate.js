function validate(schema) {
  return (req, _res, next) => {
    schema.parse(req.body);
    next();
  };
}

module.exports = validate;
