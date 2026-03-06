var express = require("express");
const puppeteer = require("puppeteer");
var router = express.Router();
const fs = require("fs").promises;
const productsList = require("./products.js");
const debug = require('debug')('app:indexRouter');
// const { getProducts }  = require("../public/js/shipping");
const { scrapingSHippingRates } = require("../public/js/shippingRates");
const { getProducts } = require('./shipping.js');

/* GET home page. */
// router.get("/", ((req, res) => {
//   res.render("index", { title: "XYZ Display Shipping" });
// })
// router.get("/", (req, res) => {
//   res.render("index", { title: "XYZ Display Shipping" });
// })


router.get("/", async function (req, res, next) {
  res.render("index", { title: "XYZ Display Shipping" });
  // await scrapingSHippingRates();
  await getProducts();
});



// explanation - https://www.youtube.com/watch?v=lgyszZhAZOI

// if (!element) {  // if element does not exist
//   console.log(`Product or link does not exist for ${url}. Moving to the next one...`);
//   continue;
// }


// async function getProducts(index) {
//   let array = [];
//   const browser = await puppeteer.launch({
//     headless: false,
//     ignoreHTTPSErrors: true,
//     args: [`--window-size=1320,780`], // setup browser window size here
//     defaultViewport: {
//       width: 1920,
//       height: 1080,
//     },
//   });
//   let iteration = 0;
//   const productsArr = productsList.productsArr; // get data from external file
//   try {
//     for (let i = 0; i < productsArr.length; i++) {
//       const page = await browser.newPage();
//       await page.goto(
//         `https://www.xyzdisplays.com/ProductDetails.asp?ProductCode=${productsArr[index]}`
//       );
//       index++;  
//       iteration = index;
//       if (i == 0) {
//         // Set screen size
//         //await page.setViewport({width: 1080, height: 1024});
//         // Wait and click on first result
//         // click add to cart
//         const addToCartSelector = "#btn_addtocart";
//         await page.waitForSelector(addToCartSelector);
//         await page.click(addToCartSelector);
//         // wait for product in the cart
//         await page.waitForTimeout(3000);
//         // go to cart page
//         const goToCartSelector = ".cart__link";
//         await page.waitForSelector(goToCartSelector);
//         await page.click(goToCartSelector);
//         // fill out shiping fields
//         const chooseStateOption = "#ShipState_dropdown";
//         await page.waitForSelector(chooseStateOption);
//         await page.waitForTimeout(3000);
  
//         // IF 2 ITERATION SKIP THIS STEP
//         const data = await page.evaluate(() => {
//           document.querySelector(
//             "select#ShipState_dropdown  option:nth-child(35)"
//           ).selected = true; // select state
//           document.querySelector("#v65-shipping-postcode").value = "07045"; // set up zip code
//           document.querySelectorAll('input[name="ShipResidential"]')[1].click(); // choose bussiness address
//           document.querySelector("#btnRecalculate").click(); // click get shipping rates
//         });
//         await page.waitForTimeout(2000);
//         const product = await page.$$eval(
//           ".v65-cart-details-cell > .carttext a",
//           (a) => {
//             return a.map((item) => {
//               const str = item.href;
//               const regex = /ProductCode=([a-zA-Z0-9]+)/;
//               const match = str.match(regex);
//               if (match) {
//                 const productCode = match[1];
//                 //console.log(productCode); // Output: ws04920
//                 return productCode;
//               } else {
//                 console.log("Product code not found.");
//               }
//             });
//           }
//         );
//         console.log(product, '- product code');
//         if(product.length === 0) {
//           next()
//         }
//         //method2
//         const shippingRates = await page.$$eval(
//           'select[name="ShippingSpeedChoice"] > option',
//           (option) => {
//             return option.map((item) => item.innerText);
//           }
//         );
//         array.push(product, shippingRates);
//         console.log(shippingRates, '- shippingRates');
//         let myData = { shippingRates };
//         //console.log(myData, '-myData');
//         await fs.writeFile("names.txt", `${product}-${shippingRates}\n`);
//         const removeFromCartSelector = ".v65-cart-item-remove-link";
//         await page.waitForSelector(removeFromCartSelector);
//         //await page.waitForTimeout(2000);
//         await page.click(removeFromCartSelector);
//         await page.waitForTimeout(2000);
//         await page.close();
//       }
//       if (i > 0) {
//         // Set screen size
//         //await page.setViewport({width: 1080, height: 1024});
//         // Wait and click on first result
//         await page.waitForTimeout(2000);
//         // click add to cart
//         const addToCartSelector = "#btn_addtocart";
//         await page.waitForSelector(addToCartSelector);
//         await page.click(addToCartSelector);
  
//         // wait for product in the cart
//         await page.waitForTimeout(2000);
//         // go to cart page
//         const goToCartSelector = ".cart__link";
//         await page.waitForSelector(goToCartSelector);
//         await page.waitForTimeout(2000);
//         await page.click(goToCartSelector);
//         await page.waitForTimeout(2000);
  
//         const product = await page.$$eval(
//           ".v65-cart-details-cell > .carttext a",
//           (a) => {
//             return a.map((item) => {
//               const str = item.href;
//               const regex = /ProductCode=([a-zA-Z0-9]+)/;
//               const match = str.match(regex);
//               if (match) {
//                 const productCode = match[1];
//                 //console.log(productCode); // Output: ws04920
//                 return productCode;
//               } else {
//                 console.log("Product code not found.");
//               }
//             });
//           }
//         );
//         if(product.length === 0) {
//           product.push(productsArr[i]);
//           next();
//         }
//         console.log(product, '-product code');
//         await page.waitForTimeout(3000);
//         // get shipping prices
//         const shippingRates = await page.$$eval(
//           'select[name="ShippingSpeedChoice"] > option',
//           (option) => {
//             return option.map((item) => item.innerText);
//           }
//         );
//         array.push(product, shippingRates);
//         console.log(shippingRates, 'shippingRates ' + iteration + ' iteration');
//         await fs.appendFile("names.txt", `${product}-${shippingRates}\n`);
//         //await fs.writeFile("names.txt", `${product}-${shippingRates}`);
  
//         //await fs.writeFile("test.txt", shipping)
  
//         // remove from cart
//         await page.waitForTimeout(2000);
//         await page.reload();
//         await page.waitForTimeout(2000);
//         const elementExists = (await page.$(".v65-cart-item-remove-link")) !== null;
  
//         if (elementExists) {
//           const removeFromCartSelector = ".v65-cart-item-remove-link";
//           await page.waitForSelector(removeFromCartSelector);
//           await Promise.all([
//             page.click(removeFromCartSelector),
//             page.waitForNavigation(),
//           ]);
//           // await page.click(removeFromCartSelector);
//           // await page.waitForTimeout(2000);
//           await page.close();
//         } else {
//           await page.close();
//         }
//       }
//     }
//   } catch (error) {
//     console.log(console.error(`An error occurred on iteration: ${iteration}`, error));
//     //next()
//     await fs.appendFile("shippingRates.txt", `${array}\n`);
//     await browser.close();
//     getProducts(iteration);
//   }
  



//   await browser.close();
// }






module.exports = router;