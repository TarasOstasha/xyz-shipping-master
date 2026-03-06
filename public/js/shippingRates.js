const puppeteer = require("puppeteer");
const fs = require("fs").promises;
const productsList = require("./products.js");
const { getProducts }  = require("./shipping");


async function scrapingSHippingRates() {
    let iteration = 0;
  //let product;
  //let shippingRates;
  let shippingRatesArray = [];
  const browser = await puppeteer.launch({
    //devtools: true,
    headless: false,
    ignoreHTTPSErrors: true,
    args: [`--window-size=1420,1320`], // setup browser window size here
    defaultViewport: {
      width: 1920,
      height: 1080,
    },
  });
  let currentUrlIsUndefined1;
  try {

    const productsArr = productsList.productsArr; // get data from external file
    console.log('step 1');
    for (let i = 0; i < productsArr.length; i++) {
      //console.log(productsArr[i], '-EACH products');
      iteration = i;
      const page = await browser.newPage();
      console.log(i, "index in shipping rates");
      //console.log(`https://www.xyzdisplays.com/ProductDetails.asp?ProductCode=${productsArr[i]}`, "product link");
      await page.goto(
        `https://www.xyzdisplays.com/ProductDetails.asp?ProductCode=${productsArr[i]}`
      );
      // check if product exist
      const currentUrlIsUndefined = () => {
        return window.location.href.localeCompare('https://www.xyzdisplays.com/ProductDetails.asp?ProductCode=undefined');
      }
      if(currentUrlIsUndefined == -1) {
        console.log(`Current URL is ${await page.evaluate(currentUrlIsUndefined)}, program is stoped`);
        //await browser.close();
        return
      }
      // currentUrlIsUndefined1 = await page.evaluate(currentUrlIsUndefined)
      // console.log(`${await page.evaluate(currentUrlIsUndefined)}, -currentUrlIsUndefined `)

      const zipCodes = [
        { zip: 60616, state: 'IL', value: 18 }, // chicago
        // { zip: 06045, state: 'NJ', value: 34 }, // montville nj
        // { zip: 10001, state: 'NY', value: 37 }, // new york
        // { zip: 32819, state: 'FL', value: 14 }, // florida
        // { zip: 78701, state: 'TX', value: 48 }, // taxes
        // { zip: 89109, state: 'NV', value: 33 }, // las vegas
        { zip: 92129, state: 'CA', value: 9 } // san diego
      ];
      console.log('step 2');
      // if (i == 0) {
        // Set screen size
        //await page.setViewport({width: 1080, height: 1024});
        // Wait and click on first result
        // click add to cart
        const addToCartSelector = "#btn_addtocart";
        await page.waitForSelector(addToCartSelector);
        await page.click(addToCartSelector);
        // wait for product in the cart
        await page.waitForTimeout(3000);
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
        await page.waitForTimeout(3000);

        // IF 2 ITERATION SKIP THIS STEP
        for(let key of zipCodes) {
          console.log(key, 'key line 82');
          await page.waitForTimeout(2000);
          await page.evaluate((key) => {
            console.log(key, 'key line 83');
            document.querySelector(
              `select#ShipState_dropdown  option:nth-child(${key.value})`
            ).selected = true; // select state
            document.querySelector("#v65-shipping-postcode").value = `${key.zip}`; // set up zip code
            document.querySelectorAll('input[name="ShipResidential"]')[1].click(); // choose bussiness address
            document.querySelector("#btnRecalculate").click(); // click get shipping rates
            //const shipping = document.querySelectorAll('select[name="ShippingSpeedChoice"]').value;//.map(item => console.log(item, 'shipping rates'));
          }, key);
          console.log('step 3');
        
          product = await page.$$eval(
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
          console.log(product, '- product code');
          if(product.length === 0) {
            continue;
          }
          console.log('step 4');
          //method2
          const shippingRates = await page.$$eval(
            
            'select[name="ShippingSpeedChoice"] > option',
            (option) => {
              return option.map((item) => item.innerText);
            }
          );
          console.log('step 5, push to the arr');  
          shippingRatesArray.push(product, shippingRates);
          console.log(shippingRates, '- shippingRates');
          let myData = { shippingRates };
          //console.log(myData, '-myData');
          //await fs.writeFile("names.txt", `${product}-${shippingRates}\n`);
          await fs.appendFile("shippingRates.txt", `${product}-${shippingRates}\n`);
          //await fs.writeFile("test.txt", shipping)
          // remove from cart
          //await page.reload();
          await page.waitForTimeout(2000);
          const removeFromCartSelector = ".v65-cart-item-remove-link";
          await page.waitForSelector(removeFromCartSelector);
          await page.waitForTimeout(2000);
          await page.click(removeFromCartSelector);
          
          await page.waitForTimeout(2000);
          await page.close();
          console.log('step 6, new loop');
        }
    }

    await browser.close();
  } catch (error) {
    console.log(console.error(`An error occurred on iteration: ${iteration}`, error));
    if(!currentUrlIsUndefined1) {
      console.log(console.error(`An error occurred on iteration: ${iteration} because of undefined product`, error));
      await browser.close();
      return
    }
    //await fs.writeFile("shippingRates.txt", `${shippingRatesArray}\n`);
    // console.log(url)
    await browser.close();
    await getProducts(iteration);
  }
}



module.exports.scrapingSHippingRates = scrapingSHippingRates;