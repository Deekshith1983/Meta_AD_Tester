import requests
import os
from dotenv import load_dotenv

load_dotenv()

TOKEN = os.getenv("META_PAGE_ACCESS_TOKEN")

def subscribe_page():
    if not TOKEN:
        print("Error: META_PAGE_ACCESS_TOKEN not found in .env")
        return

    # 1. Get Page ID
    print("Fetching Page ID...")
    resp = requests.get(f"https://graph.facebook.com/v19.0/me?access_token={TOKEN}")
    if not resp.ok:
        print(f"Failed to fetch Page ID: {resp.text}")
        return
    
    page_data = resp.json()
    page_id = page_data.get("id")
    page_name = page_data.get("name")
    print(f"Found Page: {page_name} (ID: {page_id})")

    # 2. Subscribe App to Page
    print("Subscribing App to Page for 'leadgen' events...")
    sub_resp = requests.post(
        f"https://graph.facebook.com/v19.0/{page_id}/subscribed_apps",
        params={
            "subscribed_fields": "leadgen",
            "access_token": TOKEN
        }
    )
    
    if sub_resp.ok:
        print(f"SUCCESS: App is now subscribed to page '{page_name}'. Meta will now send Webhooks for this page.")
    else:
        print(f"FAILED to subscribe: {sub_resp.text}")

if __name__ == "__main__":
    subscribe_page()
