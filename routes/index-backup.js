var express = require("express");
const puppeteer = require("puppeteer");
var router = express.Router();
const fs = require("fs").promises;
const productsList = require("./products.js");

/* GET home page. */
router.get("/", async function (req, res, next) {
  res.render("index", { title: "XYZ Display Shipping" });
  try {
    // const browser = await puppeteer.launch()
    const browser = await puppeteer.launch({
      headless: false,
      defaultViewport: {
        width: 1920,
        height: 1080,
      },
    });

    const productsArr = productsList.productsArr; // get data from external file
    // for test
    // const productsArr = [
    //   "ws04920",
    //   "ws04921",
    //   "ws04922",
    //   "ws04923",
    //   "ws04925",
    //   "or56150",
    //   "or56151",
    //   "or56152",
    //   "or56153",
    //   "or56155"
    // ];
    // (async () => {
    //   const url = window.location.href;
    // var http = new XMLHttpRequest();
    // http.open('HEAD', url, false);
    // http.send();
    // if (http.status === 404) {
    //   await page.close();
    // } }
    // )();

    for (let i = 0; i < productsArr.length; i++) {
      console.log(productsArr[i]);
      const page = await browser.newPage();
      await page.goto(
        `https://www.xyzdisplays.com/ProductDetails.asp?ProductCode=${productsArr[i]}`
      );
      // CHECK IF NOT 404
      // page.on("response", async (response) => {
      //   if (response.status() === 404) {
      //     console.log("404 Error:", response.url());
      //     await page.close();
      //   }
      // });

      if (i == 0) {
        // Set screen size
        //await page.setViewport({width: 1080, height: 1024});
        // Wait and click on first result
        // click add to cart
        const addToCartSelector = "#btn_addtocart";
        await page.waitForSelector(addToCartSelector);
        await page.click(addToCartSelector);

        // wait for product in the cart
        await page.waitForTimeout(2000);
        // go to cart page
        const goToCartSelector = ".cart__link";
        await page.waitForSelector(goToCartSelector);
        await page.click(goToCartSelector);
        // fill out shiping fields
        const chooseStateOption = "#ShipState_dropdown";
        await page.waitForSelector(chooseStateOption);
        //await page.select(chooseStateOption, 'NJ');
        //await page.select('select[name="ShipState_dropdown"]', 'NJ');
        // await page.waitForSelector(2000);
        await page.waitForTimeout(2000);

        // IF 2 ITERATION SKIP THIS STEP
        const data = await page.evaluate(() => {
          document.querySelector(
            "select#ShipState_dropdown  option:nth-child(35)"
          ).selected = true; // select state
          document.querySelector("#v65-shipping-postcode").value = "07045"; // set up zip code
          document.querySelectorAll('input[name="ShipResidential"]')[1].click(); // choose bussiness address
          document.querySelector("#btnRecalculate").click(); // click get shipping rates
          //const shipping = document.querySelectorAll('select[name="ShippingSpeedChoice"]').value;//.map(item => console.log(item, 'shipping rates'));
        });

        await page.waitForTimeout(2000);
        const product = await page.$$eval(
          ".v65-cart-details-cell > .carttext a",
          (a) => {
            return a.map((item) => {
              const str = item.href;
              const regex = /ProductCode=([a-zA-Z0-9]+)/;
              const match = str.match(regex);
              if (match) {
                const productCode = match[1];
                //console.log(productCode); // Output: ws04920
                return productCode;
              } else {
                console.log("Product code not found.");
              }
            });
          }
        );
        //method2
        const shippingRates = await page.$$eval(
          'select[name="ShippingSpeedChoice"] > option',
          (option) => {
            return option.map((item) => item.innerText);
          }
        );
        let myData = { shippingRates };
        console.log(shippingRates, product);
        await fs.writeFile("names.txt", `${product}-${shippingRates}\n`);

        //await fs.writeFile("test.txt", shipping)
        // remove from cart
        await page.reload();
        await page.waitForTimeout(2000);
        const removeFromCartSelector = ".v65-cart-item-remove-link";
        await page.waitForSelector(removeFromCartSelector);
        await page.click(removeFromCartSelector);
        await page.waitForTimeout(2000);
        await page.close();
      }
      if (i > 0) {
        // Set screen size
        //await page.setViewport({width: 1080, height: 1024});
        // Wait and click on first result
        // click add to cart
        const addToCartSelector = "#btn_addtocart";
        await page.waitForSelector(addToCartSelector);
        await page.waitForTimeout(2000);
        await page.click(addToCartSelector);

        // wait for product in the cart
        await page.waitForTimeout(2000);
        // go to cart page
        const goToCartSelector = ".cart__link";
        await page.waitForSelector(goToCartSelector);
        await page.waitForTimeout(2000);
        await page.click(goToCartSelector);
        // fill out shiping fields
        //const chooseStateOption = "#ShipState_dropdown";
        //await page.waitForSelector(chooseStateOption);
        //await page.select(chooseStateOption, 'NJ');
        //await page.select('select[name="ShipState_dropdown"]', 'NJ');
        // await page.waitForSelector(2000);
        //await page.waitForTimeout(2000);

        await page.waitForTimeout(2000);

        const product = await page.$$eval(
          ".v65-cart-details-cell > .carttext a",
          (a) => {
            return a.map((item) => {
              const str = item.href;
              const regex = /ProductCode=([a-zA-Z0-9]+)/;
              const match = str.match(regex);
              if (match) {
                const productCode = match[1];
                //console.log(productCode); // Output: ws04920
                return productCode;
              } else {
                console.log("Product code not found.");
              }
            });
          }
        );

        // get shipping prices
        const shippingRates = await page.$$eval(
          'select[name="ShippingSpeedChoice"] > option',
          (option) => {
            return option.map((item) => item.innerText);
          }
        );

        console.log(shippingRates, product);
        await fs.appendFile("names.txt", `${product}-${shippingRates}\n`);
        //await fs.writeFile("names.txt", `${product}-${shippingRates}`);

        //await fs.writeFile("test.txt", shipping)

        // remove from cart
        await page.reload();
        await page.waitForTimeout(2000);
        const elementExists =
          (await page.$(".v65-cart-item-remove-link")) !== null;
        if (elementExists) {
          const removeFromCartSelector = ".v65-cart-item-remove-link";
          await page.waitForSelector(removeFromCartSelector);
          await page.click(removeFromCartSelector);
          await page.waitForTimeout(2000);
          await page.close();
        } else {
          await page.close();
        }
      }
    }

    await browser.close();
  } catch (error) {
    console.log(error, "error");
  }
});

module.exports = router;

// explanation - https://www.youtube.com/watch?v=lgyszZhAZOI
