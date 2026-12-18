import {observation} from './rules.mjs'
const id='mark-one-post'
chrome.runtime.onInstalled.addListener(()=>{
 chrome.contextMenus.removeAll(()=>{
  chrome.contextMenus.create({id,title:'X marks the spot · Explore this post',contexts:['page','selection'],
    documentUrlPatterns:['https://x.com/*/status/*','https://twitter.com/*/status/*','https://www.x.com/*/status/*','https://www.twitter.com/*/status/*','https://mobile.twitter.com/*/status/*','https://mobile.x.com/*/status/*']})
 })
})
chrome.sidePanel.setPanelBehavior({openPanelOnActionClick:true}).catch(()=>{})
chrome.contextMenus.onClicked.addListener((info,tab)=>{
 if(info.menuItemId!==id||!Number.isInteger(tab?.windowId))return
 const mark=observation(info)
 if(!mark)return
 const opened=chrome.sidePanel.open({windowId:tab.windowId})
 chrome.storage.session.set({['mark'+tab.windowId]:{...mark,at:Date.now()}})
 opened.catch(()=>chrome.action.setBadgeText({text:'1'}))
})
