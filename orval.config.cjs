module.exports = {
  api: {
    input: 'http://localhost:8082/validujeme/v3/api-docs',
    output: {
      target: './src/api/generated.ts',
      client: 'react-query',
      httpClient: 'axios',
      mode: 'single',
      formatter: 'prettier',
      override: {
        mutator: {
          path: './src/axios-instance.ts',
          name: 'axiosInstance',
        },
        formData: true,
      },
    },
  },
};
