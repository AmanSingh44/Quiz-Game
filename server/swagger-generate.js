import swaggerAutogen from "swagger-autogen";

const outputFile = "./swagger-output.json";

const endpointsFiles = ["./index.js"];

swaggerAutogen(outputFile, endpointsFiles).then(() => {
  console.log("swagger documentation generated");
});
