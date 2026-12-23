const app = require('./app');
const env = require('./config/env');

app.listen(env.PORT, '0.0.0.0', () => {
  console.log(`FOODIE EXPRESS API running on http://localhost:${env.PORT}`);
});
