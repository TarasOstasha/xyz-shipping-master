const puppeteer = require("puppeteer");
const productsList = require("./products.js");
const fs = require("fs").promises;

async function getProducts(index) {
  let array = [];
  const browser = await puppeteer.launch({
    headless: false,
    ignoreHTTPSErrors: true,
    args: [`--window-size=1320,780`], // setup browser window size here
    defaultViewport: {
      width: 1920,
      height: 1080,
    },
  });
  let currentUrlIsUndefined;
  let iteration = 0;
  index = 0;
  const productsArr = productsList.productsArr; // get data from external file
  const page = await browser.newPage();
  try {
    for (let i = 0; i < productsArr.length; i++) {
      
      console.log(productsArr[i]);
      await page.goto(
        `https://www.xyzdisplays.com/ProductDetails.asp?ProductCode=${productsArr[index]}`
      );
      // check if product exist
      currentUrlIsUndefined = await page(() => window.location.href.localeCompare('https://www.xyzdisplays.com/ProductDetails.asp?ProductCode=undefined'));
      if(currentUrlIsUndefined == -1) {
        console.log(`Current URL is ${await page.evaluate(currentUrlIsUndefined)}, program is stoped`);
        //await browser.close();
        return
      }
      currentUrlIsUndefined1 = await page.evaluate(currentUrlIsUndefined)
      if(!currentUrlIsUndefined1) {
        console.log(console.error(`An error occurred on iteration: ${iteration} because of undefined product`, error));
        await browser.close();
        return
      }
      
      index++;  
      iteration = index;
      // stop iteration when page is undefined
      // const currentUrlIsUndefined = () => {
      //   return window.location.href == 'https://www.xyzdisplays.com/ProductDetails.asp?ProductCode=undefined';
      // }
      // if(!currentUrlIsUndefined) {
      //   console.log(`current URL is: ${await page.evaluate(currentUrlIsUndefined)}, program is stopped`);
      //   await browser.close();
      //   return false;
      // }
      const zipCodes = [
        { zip: 60616, state: 'IL', value: 18 }, // chicago
        { zip: 10001, state: 'NY', value: 37 }, // new york
        { zip: 32819, state: 'FL', value: 14 }, // florida
        { zip: 78701, state: 'TX', value: 48 }, // taxes
        { zip: 89109, state: 'NV', value: 33 }, // las vegas
        { zip: 92129, state: 'CA', value: 9 } // san diego
      ];
      for(let key of zipCodes) {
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
          await page.waitForTimeout(3000);
    
          // IF 2 ITERATION SKIP THIS STEP
          await page.evaluate((key) => {
            document.querySelector(
              `select#ShipState_dropdown  option:nth-child(${key.value})`
            ).selected = true; // select state
            document.querySelector("#v65-shipping-postcode").value = `${key.zip}`; // set up zip code
            document.querySelectorAll('input[name="ShipResidential"]')[1].click(); // choose bussiness address
            document.querySelector("#btnRecalculate").click(); // click get shipping rates
          }, key);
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
          console.log(product, '- product code');
          if(product.length === 0) {
            continue
          }
          //method2
          const shippingRates = await page.$$eval(
            'select[name="ShippingSpeedChoice"] > option',
            (option) => {
              return option.map((item) => item.innerText);
            }
          );
          array.push(product, shippingRates);
          console.log(shippingRates, '- shippingRates');
          let myData = { shippingRates };
          //console.log(myData, '-myData');
          //await fs.writeFile("names.txt", `${product}-${shippingRates}\n`);
          await fs.appendFile("shippingRates.txt", `${product}-${shippingRates}\n`);
          const removeFromCartSelector = ".v65-cart-item-remove-link";
          await page.waitForSelector(removeFromCartSelector);
          //await page.waitForTimeout(2000);
          await page.click(removeFromCartSelector);
          await page.waitForTimeout(2000);
          await page.close();
        // }
        // if (i > 0) {
        //   // Set screen size
        //   //await page.setViewport({width: 1080, height: 1024});
        //   // Wait and click on first result
        //   await page.waitForTimeout(2000);
        //   // click add to cart
        //   const addToCartSelector = "#btn_addtocart";
        //   await page.waitForSelector(addToCartSelector);
        //   await page.click(addToCartSelector);
    
        //   // wait for product in the cart
        //   await page.waitForTimeout(2000);
        //   // go to cart page
        //   const goToCartSelector = ".cart__link";
        //   await page.waitForSelector(goToCartSelector);
        //   await page.waitForTimeout(2000);
        //   await page.click(goToCartSelector);
        //   await page.waitForTimeout(2000);
    
        //   const product = await page.$$eval(
        //     ".v65-cart-details-cell > .carttext a",
        //     (a) => {
        //       return a.map((item) => {
        //         const str = item.href;
        //         const regex = /ProductCode=([a-zA-Z0-9]+)/;
        //         const match = str.match(regex);
        //         if (match) {
        //           const productCode = match[1];
        //           //console.log(productCode); // Output: ws04920
        //           return productCode;
        //         } else {
        //           console.log("Product code not found.");
        //         }
        //       });
        //     }
        //   );
        //   if(product.length === 0) {
        //     product.push(productsArr[i]);
        //     continue
        //   }
        //   console.log(product, '-product code');
        //   await page.waitForTimeout(3000);
        //   // get shipping prices
        //   const shippingRates = await page.$$eval(
        //     'select[name="ShippingSpeedChoice"] > option',
        //     (option) => {
        //       return option.map((item) => item.innerText);
        //     }
        //   );
        //   array.push(product, shippingRates);
        //   console.log(shippingRates, 'shippingRates ' + iteration + ' iteration');
        //   //await fs.appendFile("names.txt", `${product}-${shippingRates}\n`); 
        //   await fs.appendFile("shippingRates.txt", `${product}-${shippingRates}\n`); 
        //   //await fs.writeFile("names.txt", `${product}-${shippingRates}`);
    
        //   //await fs.writeFile("test.txt", shipping)
    
        //   // remove from cart
        //   await page.waitForTimeout(2000);
        //   await page.reload();
        //   await page.waitForTimeout(2000);
        //   const elementExists = (await page.$(".v65-cart-item-remove-link")) !== null;
    
        //   if (elementExists) {
        //     const removeFromCartSelector = ".v65-cart-item-remove-link";
        //     await page.waitForSelector(removeFromCartSelector);
        //     await Promise.all([
        //       page.click(removeFromCartSelector),
        //       page.waitForNavigation(),
        //     ]);
        //     // await page.click(removeFromCartSelector);
        //     // await page.waitForTimeout(2000);
        //     await page.close();
        //   } else {
        //     await page.close();
        //   }
        // }
      }
        

    }
  } catch (error) {
    console.log(console.error(`An error occurred on iteration: ${iteration}`, error));
    //next()
    //await fs.appendFile("shippingRates.txt", `${array}\n`);
    //console.log(currentUrlIsUndefined1, '-currentUrlIsUndefined1')
    if(!currentUrlIsUndefined) {
      console.log(console.error(`An error occurred on iteration: ${iteration} because of undefined product`));
      await browser.close();
      return
    }
    await browser.close();
    getProducts(iteration);
  }
  



  await browser.close();
}



module.exports.getProducts = getProducts;