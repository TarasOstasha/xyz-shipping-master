// Update code to use puppeteer-real-browser with visible window
const { connect } = require("puppeteer-real-browser");
const productsList = require("./bn-products");
const fs = require("fs").promises;
const chalk = require("chalk");

let iteration = 0;
let index = 0;

// Helper function to delay/sleep
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Helper function to check and wait for captcha to be solved
async function handleCaptchaIfPresent(page, context = '') {
  const hasCaptcha = await page.evaluate(() => {
    const body = document.body.innerText || '';
    return body.includes('Performing security verification') || 
           body.includes('Verify you are human') ||
           body.includes('controlled by automated test software');
  });
  
  if (hasCaptcha) {
    console.log(chalk.yellow(`⚠️  CAPTCHA detected ${context} - Please solve it manually in the browser...`));
    console.log(chalk.yellow(`Waiting for you to solve the captcha...`));
    
    // Wait for Cloudflare to complete verification
    await page.waitForFunction(
      () => {
        const body = document.body.innerText || '';
        const noCaptcha = !body.includes('Performing security verification') && 
                         !body.includes('Verify you are human') &&
                         !body.includes('controlled by automated test software');
        return noCaptcha;
      },
      { timeout: 180000, polling: 1000 }
    );
    
    console.log(chalk.green(`✓ CAPTCHA solved! Continuing...`));
    await delay(5000);
    return true;
  }
  return false;
}

async function getProducts(indexParam = 0) {
  if (typeof indexParam === "number" && indexParam >= 0) {
    index = indexParam;
  }

  console.log(chalk.green(index, "-index"));
  console.log(chalk.green(iteration, "-iteration"));

  // Connect using puppeteer-real-browser with VISIBLE window
  console.log(chalk.blue("Launching real browser (VISIBLE window)..."));
  const { browser, page } = await connect({
    headless: false,  // VISIBLE WINDOW
    args: ["--window-size=1920,1080"],
    customConfig: {},
    turnstile: true,
    connectOption: {},
    disableXvfb: false,
    ignoreAllFlags: false
  });

  await page.setViewport({
    width: 1920,
    height: 1080
  });

  const productsArr = productsList.productsArr;
  
  console.log(chalk.green("✓ Real browser launched successfully! You should see the browser window."));

  try {
    console.log(chalk.blue("Starting scraping session..."));
    
    // Initial navigation to establish session
    console.log(chalk.blue("Performing initial navigation to establish session..."));
    await page.goto('https://www.xyzdisplays.com/', { waitUntil: "networkidle2", timeout: 60000 });
    
    // Check for initial captcha
    await handleCaptchaIfPresent(page, 'on initial page');
    
    console.log(chalk.blue("Session ready, starting product processing..."));
    
    for (let i = 0; i < productsArr.length; i++) {
      console.log(chalk.yellow(`\n=== Processing ${productsArr[index]} (iteration ${i + 1}) ===`));
      
      // Navigate to product
      try {
        await page.goto(
          `https://www.xyzdisplays.com/ProductDetails.asp?ProductCode=${productsArr[index]}`,
          { waitUntil: "networkidle2", timeout: 60000 }
        );
        
        // Check for captcha after navigation
        await handleCaptchaIfPresent(page, `for product ${productsArr[index]}`);
        
      } catch (navError) {
        console.log(chalk.red(`Navigation failed for ${productsArr[index]}, skipping...`));
        await fs.appendFile("names.txt", `${productsArr[index]}-NAVIGATION_FAILED\n`);
        index++;
        iteration = index;
        continue;
      }

      index++;
      iteration = index;

      // Random delay (2-5 seconds)
      const randomDelay = Math.floor(Math.random() * 3000) + 2000;
      console.log(chalk.gray(`Waiting ${randomDelay}ms before clicking...`));
      await delay(randomDelay);

      // Add to cart
      console.log(chalk.cyan("Clicking 'Add to Cart'..."));
      try {
        await page.waitForSelector("#btn_addtocart", { timeout: 15000 });
        await page.click("#btn_addtocart");
      } catch (selectorError) {
        console.log(chalk.red(`Add to cart button not found for ${productsArr[index-1]}, skipping...`));
        await fs.appendFile("names.txt", `${productsArr[index-1]}-NO_ADD_TO_CART_BUTTON\n`);
        continue;
      }

      await delay(3000);

      // Go to cart
      console.log(chalk.cyan("Navigating to cart..."));
      await page.waitForSelector(".cart__link");
      await page.click(".cart__link");
      await delay(3000);

      // For FIRST product only - set shipping details
      if (i === 0) {
        console.log(chalk.magenta("First product - Setting up shipping details..."));
        await page.waitForSelector("#ShipState_dropdown");
        await delay(2000);

        await page.evaluate(() => {
          const opt = document.querySelector("select#ShipState_dropdown option:nth-child(9)");
          const sel = document.querySelector("#ShipState_dropdown");
          if (opt && sel) sel.value = opt.getAttribute("value");

          const zip = document.querySelector("#v65-shipping-postcode");
          if (zip) zip.value = "90210";

          const radios = document.querySelectorAll('input[name="ShipResidential"]');
          if (radios[1]) radios[1].click();
        });

        console.log(chalk.magenta("Clicking 'Recalculate'..."));
        await page.waitForSelector("#btnRecalculate");
        await page.click("#btnRecalculate");
        
        console.log(chalk.gray("Waiting for shipping rates to load..."));
        // Wait for network to settle after recalculation
        await delay(5000); // Give it time to load
        
        // Verify rates are present
        const ratesLoaded = await page.evaluate(() => {
          const sel = document.querySelector('select[name="ShippingSpeedChoice"]');
          if (!sel) return false;
          
          // Count options with actual shipping rates
          const rateOptions = Array.from(sel.options).filter(opt => 
            opt.value && opt.value !== "0" && opt.innerText && opt.innerText.includes('$')
          );
          
          return rateOptions.length > 0;
        });
        
        if (!ratesLoaded) {
          console.log(chalk.yellow("⚠️  Shipping rates didn't load, waiting longer..."));
          await delay(5000);
        }
        
        console.log(chalk.green("✓ Shipping rates loaded"));
      }

      // Get product code
      console.log(chalk.cyan("Extracting product code..."));
      await page.waitForSelector(".v65-cart-details-cell > .carttext a");
      const product = await page.$$eval(
        ".v65-cart-details-cell > .carttext a",
        (links) => {
          const regex = /ProductCode=([\w-]+)/;
          return Array.from(links)
            .map((a) => {
              const m = (a.href || "").match(regex);
              return m ? m[1] : null;
            })
            .filter(Boolean);
        }
      );

      if (product.length === 0) {
        console.log(chalk.yellow(`No product found in cart, skipping...`));
        continue;
      }

      // Get shipping rates
      console.log(chalk.cyan("Extracting shipping rates..."));
      await page.waitForSelector('select[name="ShippingSpeedChoice"] > option');
      const shippingRates = await page.$$eval(
        'select[name="ShippingSpeedChoice"] > option',
        (options) => options.map((o) => (o.innerText || "").trim())
      );

      console.log(chalk.green(`✓ ${product[0]}: ${shippingRates.join(', ')}`));
      await fs.appendFile("names.txt", `${product}-${shippingRates}\n`);

      // Remove from cart
      console.log(chalk.cyan("Removing item from cart..."));
      await delay(2000);
      const elementExists = (await page.$(".v65-cart-item-remove-link")) !== null;

      if (elementExists) {
        await page.click(".v65-cart-item-remove-link");
        await delay(2000);
      }
      
      console.log(chalk.green(`✓ Product ${i + 1} completed\n`));
    }
    
    console.log(chalk.blue.bold("\n✓✓✓ Scraping completed successfully! ✓✓✓"));
    
  } catch (error) {
    console.log(chalk.red(`\n❌ An error occurred on iteration: ${iteration}`));
    console.log(error);
    await browser.close();
    console.log(chalk.yellow(`\n⟳ Restarting from iteration ${iteration}...`));
    getProducts(iteration);
    return;
  }

  await page.close();
  await browser.close();
  console.log(chalk.blue("Browser closed."));
}

module.exports.getProducts = getProducts;
